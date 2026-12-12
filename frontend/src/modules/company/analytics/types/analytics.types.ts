export interface ProjectProgress {
  project_id: number;
  overall_percent_complete: number;
  activities_tracked: number;
}

export interface BudgetVsActual {
  project_id: number;
  total_budget: number;
  actual_spend: number;
  variance: number;
  utilization_percent: number | null;
}

export interface ResourceUtilization {
  project_id: number;
  team_size: number;
  status: string;
}

export interface TurnoverRow {
  material_id: number;
  consumed: number;
  current_on_hand: number;
  turnover_ratio: number;
}

export interface ReorderAlertRow {
  material_id: number;
  material_name: string;
  quantity_on_hand: number;
  reorder_level: number;
}

export interface SlowMovingRow {
  material_id: number;
  material_name: string;
  quantity_on_hand: number;
  last_updated: string | null;
}
