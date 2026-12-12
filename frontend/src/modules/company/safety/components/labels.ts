export const humanize = (s: string | null | undefined) => (s ? s.replace(/_/g, ' ') : '—');

export { today } from '../../shared/utils/format';

export const severityTone = (s: string) =>
  ({ low: 'neutral', medium: 'amber', high: 'rust', critical: 'rust' } as const)[s as 'low'] ?? 'neutral';
