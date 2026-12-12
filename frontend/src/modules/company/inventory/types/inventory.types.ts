export interface MaterialCategory {
  id: number;
  name: string;
}

export interface Material {
  id: number;
  code: string;
  name: string;
  unit: string;
  reorder_level: number;
  category?: MaterialCategory | null;
}

export interface CreateMaterialPayload {
  code: string;
  name: string;
  category_id?: number;
  unit: string;
  reorder_level?: number;
}

export interface SiteInventoryRow {
  project_id: number;
  material: { id: number; code: string; name: string; unit: string };
  quantity_on_hand: number;
  below_reorder_level: boolean;
  last_updated: string;
}

export interface StockTransactionPayload {
  project_id: number;
  material_id: number;
  quantity: number;
}

export interface MaterialTransferPayload {
  from_project_id: number;
  to_project_id: number;
  material_id: number;
  quantity: number;
  transfer_date: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}
