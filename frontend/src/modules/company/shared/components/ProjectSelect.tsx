import { useGetProjectsQuery } from '../../project-execution/api/projectApi';
import { Select } from './ui';

export function ProjectSelect({
  value,
  onChange,
  allowAll = false,
  required = false,
}: {
  value: number | undefined;
  onChange: (id: number | undefined) => void;
  allowAll?: boolean;
  required?: boolean;
}) {
  const { data, isLoading } = useGetProjectsQuery();

  return (
    <Select
      value={value ?? ''}
      required={required}
      disabled={isLoading}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}
    >
      <option value="">{allowAll ? 'All projects' : 'Select project…'}</option>
      {data?.data.map((p) => (
        <option key={p.id} value={p.id}>
          {p.project_code} — {p.name}
        </option>
      ))}
    </Select>
  );
}
