<?php

declare(strict_types=1);

use App\Modules\Company\ProjectExecution\Http\Controllers\CalendarController;
use App\Modules\Company\ProjectExecution\Http\Controllers\HandoverController;
use App\Modules\Company\ProjectExecution\Http\Controllers\IssueController;
use App\Modules\Company\ProjectExecution\Http\Controllers\MyWorkController;
use App\Modules\Company\ProjectExecution\Http\Controllers\ProgressController;
use App\Modules\Company\ProjectExecution\Http\Controllers\ProjectController;
use App\Modules\Company\ProjectExecution\Http\Controllers\SnagController;
use App\Modules\Company\ProjectExecution\Http\Controllers\TaskController;
use App\Modules\Company\ProjectExecution\Http\Controllers\WbsController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Project Planning & Execution Module Routes
|--------------------------------------------------------------------------
| Mounted at /api/company/projects by ProjectExecutionServiceProvider.
|
| IMPORTANT: all fixed-segment routes (/tasks, /issues, /wbs-items,
| /milestones/...) are declared BEFORE the /{project} wildcard below.
| Laravel matches routes in registration order, and /{project} uses route
| model binding — if it were registered first, a request to /tasks would
| bind "tasks" as a project ID and 404 on the wrong resource instead of
| falling through to the real /tasks route.
*/

Route::middleware(['api', 'auth:sanctum'])->group(function () {

    // --- Fixed-segment routes first ---

    Route::middleware('feature:PROJECT_EXECUTION,WBS_PLANNING,PROJECT_EXECUTION.WBS_PLANNING.create')
        ->post('/wbs-items', [WbsController::class, 'store']);
    Route::middleware('feature:PROJECT_EXECUTION,WBS_PLANNING,PROJECT_EXECUTION.WBS_PLANNING.create')
        ->post('/wbs-items/{wbsItem}/activities', [WbsController::class, 'storeActivity']);

    Route::middleware('feature:PROJECT_EXECUTION,WBS_PLANNING,PROJECT_EXECUTION.WBS_PLANNING.create')
        ->patch('/activities/{activity}', [WbsController::class, 'updateActivity']);
    Route::middleware('feature:PROJECT_EXECUTION,PROGRESS_MONITORING,PROJECT_EXECUTION.PROGRESS_MONITORING.edit')
        ->match(['put', 'patch'], '/milestones/{milestone}', [WbsController::class, 'updateMilestone'])->whereNumber('milestone');
    Route::middleware('feature:PROJECT_EXECUTION,PROGRESS_MONITORING,PROJECT_EXECUTION.PROGRESS_MONITORING.edit')
        ->delete('/milestones/{milestone}', [WbsController::class, 'destroyMilestone'])->whereNumber('milestone');
    Route::middleware('feature:PROJECT_EXECUTION,PROGRESS_MONITORING,PROJECT_EXECUTION.PROGRESS_MONITORING.edit')
        ->patch('/milestones/{milestone}/achieve', [ProgressController::class, 'achieveMilestone']);

    Route::middleware('feature:PROJECT_EXECUTION,TASK_COLLABORATION,PROJECT_EXECUTION.TASK_COLLABORATION.view')
        ->get('/tasks', [TaskController::class, 'index']);
    Route::middleware('feature:PROJECT_EXECUTION,TASK_COLLABORATION,PROJECT_EXECUTION.TASK_COLLABORATION.create')
        ->post('/tasks', [TaskController::class, 'store']);
    Route::middleware('feature:PROJECT_EXECUTION,TASK_COLLABORATION,PROJECT_EXECUTION.TASK_COLLABORATION.edit')
        ->patch('/tasks/{task}/status', [TaskController::class, 'updateStatus']);

    Route::middleware('feature:PROJECT_EXECUTION,TASK_COLLABORATION,PROJECT_EXECUTION.TASK_COLLABORATION.create')
        ->post('/issues', [IssueController::class, 'store']);
    Route::middleware('feature:PROJECT_EXECUTION,TASK_COLLABORATION,PROJECT_EXECUTION.TASK_COLLABORATION.edit')
        ->patch('/issues/{issue}/status', [IssueController::class, 'updateStatus']);

    // --- To-do list and personal schedule (/projects/my-tasks, /projects/my-schedule) ---
    Route::middleware('feature:PROJECT_EXECUTION,TASK_COLLABORATION,PROJECT_EXECUTION.TASK_COLLABORATION.view')->group(function () {
        Route::get('/my-tasks', [MyWorkController::class, 'index']);
        Route::get('/my-schedule', [MyWorkController::class, 'schedule']);
    });
    Route::middleware('feature:PROJECT_EXECUTION,TASK_COLLABORATION,PROJECT_EXECUTION.TASK_COLLABORATION.create')
        ->post('/my-tasks', [MyWorkController::class, 'store']);
    Route::middleware('feature:PROJECT_EXECUTION,TASK_COLLABORATION,PROJECT_EXECUTION.TASK_COLLABORATION.edit')->group(function () {
        Route::match(['put', 'patch'], '/my-tasks/{task}', [MyWorkController::class, 'update'])->whereNumber('task');
        Route::delete('/my-tasks/{task}', [MyWorkController::class, 'destroy'])->whereNumber('task');
    });

    // --- Snag / punch list and handover (fixed segments, before the /{project} wildcard) ---
    $view = 'feature:PROJECT_EXECUTION,TASK_COLLABORATION,PROJECT_EXECUTION.TASK_COLLABORATION.view';
    $create = 'feature:PROJECT_EXECUTION,TASK_COLLABORATION,PROJECT_EXECUTION.TASK_COLLABORATION.create';
    $edit = 'feature:PROJECT_EXECUTION,TASK_COLLABORATION,PROJECT_EXECUTION.TASK_COLLABORATION.edit';

    Route::middleware($view)->get('/snags/{snag}', [SnagController::class, 'show'])->whereNumber('snag');
    Route::middleware($edit)->patch('/snags/{snag}', [SnagController::class, 'update'])->whereNumber('snag');
    Route::middleware($edit)->delete('/snags/{snag}', [SnagController::class, 'destroy'])->whereNumber('snag');
    Route::middleware($edit)->patch('/snags/{snag}/status', [SnagController::class, 'updateStatus'])->whereNumber('snag');
    Route::middleware($create)->post('/snags/{snag}/comments', [SnagController::class, 'comment'])->whereNumber('snag');
    Route::middleware($create)->post('/snags/{snag}/photos', [SnagController::class, 'uploadPhoto'])->whereNumber('snag');

    Route::middleware($view)->get('/handovers/{handover}', [HandoverController::class, 'show'])->whereNumber('handover');
    Route::middleware($edit)->delete('/handovers/{handover}', [HandoverController::class, 'destroy'])->whereNumber('handover');
    Route::middleware($edit)->post('/handovers/{handover}/items', [HandoverController::class, 'storeItem'])->whereNumber('handover');
    Route::middleware('feature:PROJECT_EXECUTION,PROGRESS_MONITORING,PROJECT_EXECUTION.PROGRESS_MONITORING.edit')
        ->post('/handovers/{handover}/sign-off', [HandoverController::class, 'signOff'])->whereNumber('handover');
    Route::middleware($edit)->patch('/handover-items/{item}', [HandoverController::class, 'updateItem'])->whereNumber('item');
    Route::middleware($edit)->delete('/handover-items/{item}', [HandoverController::class, 'destroyItem'])->whereNumber('item');

    // --- Project collection + wildcard routes ---

    Route::middleware('feature:PROJECT_EXECUTION,PROJECT_SETUP,PROJECT_EXECUTION.PROJECT_SETUP.view')
        ->get('/', [ProjectController::class, 'index']);
    Route::middleware('feature:PROJECT_EXECUTION,PROJECT_SETUP,PROJECT_EXECUTION.PROJECT_SETUP.create')
        ->post('/', [ProjectController::class, 'store']);

    Route::middleware('feature:PROJECT_EXECUTION,PROJECT_SETUP,PROJECT_EXECUTION.PROJECT_SETUP.view')
        ->get('/{project}', [ProjectController::class, 'show']);
    Route::middleware('feature:PROJECT_EXECUTION,PROJECT_SETUP,PROJECT_EXECUTION.PROJECT_SETUP.view')
        ->get('/{project}/calendar', [CalendarController::class, 'show']);
    Route::middleware($view)->get('/{project}/snags', [SnagController::class, 'index']);
    Route::middleware($create)->post('/{project}/snags', [SnagController::class, 'store']);
    Route::middleware($view)->get('/{project}/handovers', [HandoverController::class, 'index']);
    Route::middleware($edit)->post('/{project}/handovers', [HandoverController::class, 'store']);
    Route::middleware('feature:PROJECT_EXECUTION,PROJECT_SETUP,PROJECT_EXECUTION.PROJECT_SETUP.view')
        ->get('/{project}/schedule', [WbsController::class, 'schedule']);
    Route::middleware('feature:PROJECT_EXECUTION,PROJECT_SETUP,PROJECT_EXECUTION.PROJECT_SETUP.edit')
        ->match(['put', 'patch'], '/{project}', [ProjectController::class, 'update']);
    Route::middleware('feature:PROJECT_EXECUTION,PROJECT_SETUP,PROJECT_EXECUTION.PROJECT_SETUP.edit')
        ->delete('/{project}', [ProjectController::class, 'destroy']);
    Route::middleware('feature:PROJECT_EXECUTION,PROGRESS_MONITORING,PROJECT_EXECUTION.PROGRESS_MONITORING.edit')
        ->patch('/{project}/status', [ProjectController::class, 'updateStatus']);

    Route::middleware('feature:PROJECT_EXECUTION,PROJECT_SETUP,PROJECT_EXECUTION.PROJECT_SETUP.edit')
        ->post('/{project}/team', [ProjectController::class, 'assignTeamMember']);
    Route::middleware('feature:PROJECT_EXECUTION,PROJECT_SETUP,PROJECT_EXECUTION.PROJECT_SETUP.edit')
        ->delete('/{project}/team/{userId}', [ProjectController::class, 'removeTeamMember']);

    Route::middleware('feature:PROJECT_EXECUTION,PROGRESS_MONITORING,PROJECT_EXECUTION.PROGRESS_MONITORING.create')
        ->post('/{project}/progress-updates', [ProgressController::class, 'storeProgress']);
    Route::middleware('feature:PROJECT_EXECUTION,PROGRESS_MONITORING,PROJECT_EXECUTION.PROGRESS_MONITORING.create')
        ->post('/{project}/milestones', [ProgressController::class, 'storeMilestone']);
    Route::middleware('feature:PROJECT_EXECUTION,PROGRESS_MONITORING,PROJECT_EXECUTION.PROGRESS_MONITORING.create')
        ->post('/{project}/delays', [ProgressController::class, 'storeDelay']);
});
