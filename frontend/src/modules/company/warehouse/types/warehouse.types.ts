import type { ApprovalSummary } from '../../shared/components/ApprovalProgress';

export interface PaginatedResponse<T> {
  data: T[];
  meta?: { current_page: number; last_page: number; total: number };
}

type Ref = { id: number; code: string; name: string };
type MaterialRef = Ref & { unit: string; reorder_level?: number };

export type WarehouseType = 'central' | 'regional' | 'site' | 'transit';

export interface Warehouse {
  id: number;
  code: string;
  name: string;
  type: WarehouseType;
  parent_id: number | null;
  project_id: number | null;
  address: string | null;
  manager_id: number | null;
  area_sqft: number | null;
  is_active: boolean;
  bins_count?: number;
  parent?: Ref | null;
  project?: { id: number; name: string } | null;
  manager?: { id: number; name: string } | null;
  bins?: WarehouseBin[];
  children?: (Ref & { type: WarehouseType })[];
}

export interface WarehouseBin {
  id: number;
  warehouse_id: number;
  code: string;
  zone: string | null;
  rack: string | null;
  capacity: number | null;
  is_active: boolean;
}

export interface StockRow {
  warehouse: Ref & { type: WarehouseType };
  material: MaterialRef;
  on_hand: number;
  reserved: number;
  available: number;
  avg_unit_cost: number;
  value: number;
  bins: { bin_id: number | null; bin: string | null; quantity: number }[];
  last_movement_at: string | null;
}

export type MovementType = 'receipt' | 'dispatch' | 'transfer_out' | 'transfer_in' | 'adjustment';

export interface Movement {
  id: number;
  type: MovementType;
  quantity: number;
  unit_cost: number;
  balance_after: number;
  reference_type: string | null;
  reference_id: number | null;
  remarks: string | null;
  moved_at: string;
  material: MaterialRef;
  warehouse: Ref;
  bin: { id: number; code: string } | null;
  mover: { id: number; name: string } | null;
}

export interface LineItem {
  material_id: number;
  quantity: number;
  unit_cost?: number;
  bin_id?: number | null;
}

export type TransferStatus = 'requested' | 'approved' | 'rejected' | 'in_transit' | 'received' | 'cancelled';

export interface Transfer {
  id: number;
  transfer_no: string;
  from_warehouse_id: number;
  to_warehouse_id: number;
  status: TransferStatus;
  needed_by: string | null;
  vehicle_no: string | null;
  remarks: string | null;
  created_at: string;
  approved_at: string | null;
  dispatched_at: string | null;
  received_at: string | null;
  from_warehouse: Ref;
  to_warehouse: Ref;
  requester: { id: number; name: string } | null;
  approver: { id: number; name: string } | null;
  items: { id: number; material_id: number; quantity: number; received_quantity: number | null; unit_cost: number; material: MaterialRef }[];
  approval?: ApprovalSummary | null;
}

export interface Reservation {
  id: number;
  warehouse_id: number;
  material_id: number;
  project_id: number | null;
  quantity: number;
  status: 'active' | 'released' | 'fulfilled';
  needed_by: string | null;
  remarks: string | null;
  created_at: string;
  material: MaterialRef;
  warehouse: Ref;
  project: { id: number; name: string } | null;
}

export interface StockCount {
  id: number;
  warehouse_id: number;
  count_date: string;
  status: 'draft' | 'posted';
  posted_at: string | null;
  remarks: string | null;
  items_count?: number;
  warehouse?: Ref;
  counter?: { id: number; name: string } | null;
  items?: { id: number; material_id: number; bin_id: number | null; system_quantity: number; counted_quantity: number; variance: number; material: MaterialRef }[];
}

export interface WarehouseKpi {
  warehouse_id: number;
  code: string;
  name: string;
  type: WarehouseType;
  stock_value: number;
  sku_count: number;
  bin_count: number;
  utilization_percent: number | null;
  inbound_30d: number;
  outbound_30d: number;
  movements_30d: number;
  open_transfers: number;
}

export interface ReorderAlert {
  material_id: number;
  code: string;
  name: string;
  unit: string;
  reorder_level: number | string;
  on_hand: number | string;
  shortfall: number;
}

export interface AgingReport {
  value_by_age: Record<'0_30' | '31_60' | '61_90' | '90_plus', number>;
  slow_moving: { warehouse: string; material: string; unit: string; quantity: number; value: number; days_since_movement: number }[];
}
