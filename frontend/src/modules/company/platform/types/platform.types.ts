export interface AuditLogEntry {
  id: number;
  user: { id: number; name: string } | null;
  action: string;
  entity_type: string;
  entity_id: number;
  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}

export type IntegrationType = 'whatsapp' | 'email' | 'api' | 'tally';
export type IntegrationStatus = 'connected' | 'disconnected' | 'error';

export interface Integration {
  id: number;
  type: IntegrationType;
  status: IntegrationStatus;
  connected_at: string | null;
}

export interface ConnectIntegrationPayload {
  type: IntegrationType;
  config: Record<string, unknown>;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}
