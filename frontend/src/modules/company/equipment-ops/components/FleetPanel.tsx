import { useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import { useAssignOperatorMutation, useGetFleetQuery, useLogFuelMutation, useLogUsageMutation, useRaiseJobMutation, useUpdateDetailsMutation } from '../api/equipmentOpsApi';
import type { FleetItem, JobType } from '../types/equipmentOps.types';
import { Badge, Button, EmptyState, ErrorState, Field, Input, LoadingState, Select, Table, Tbody, Td, Textarea, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { formatQty, humanize, today } from '../../shared/utils/format';
import { rtkErrorMessage } from '../../shared/utils/rtkError';
import { useEquipmentOpsPermissions } from '../hooks/useEquipmentOpsPermissions';

const STATUS_TONE = { available: 'green', in_use: 'navy', maintenance: 'rust', retired: 'neutral' } as const;

type Action = 'usage' | 'fuel' | 'operator' | 'job' | 'details';

async function run(fn: () => Promise<unknown>, msg: string, done: () => void) {
  try {
    await fn();
    toast.success(msg);
    done();
  } catch (err) {
    toast.error(rtkErrorMessage(err));
  }
}

function ActionModal({ item, action, onClose }: { item: FleetItem; action: Action; onClose: () => void }) {
  const [logUsage, u] = useLogUsageMutation();
  const [logFuel, f] = useLogFuelMutation();
  const [assign, o] = useAssignOperatorMutation();
  const [raise, r] = useRaiseJobMutation();
  const [update, d] = useUpdateDetailsMutation();
  const busy = u.isLoading || f.isLoading || o.isLoading || r.isLoading || d.isLoading;
  const unit = item.meter_unit === 'hours' ? 'hrs' : 'km';

  const [usage, setUsage] = useState({ log_date: today(), start_meter: item.current_meter, end_meter: 0, idle_hours: 0, operator_name: item.operator?.name ?? '', work_description: '' });
  const [fuel, setFuel] = useState({ log_date: today(), quantity: 0, rate: 0, meter_reading: item.current_meter, vendor: '' });
  const [op, setOp] = useState({ operator_name: '', licence_no: '', from_date: today() });
  const [job, setJob] = useState({ type: 'breakdown' as JobType, description: '', vendor: '' });
  const [det, setDet] = useState({ registration_no: item.registration_no ?? '', make_model: item.make_model ?? '', fuel_type: item.fuel_type, meter_unit: item.meter_unit, current_meter: item.current_meter });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const id = item.id;
    if (action === 'usage') run(() => logUsage({ id, ...usage, operator_name: usage.operator_name || undefined, work_description: usage.work_description || undefined }).unwrap(), 'Usage logged', onClose);
    if (action === 'fuel') run(() => logFuel({ id, ...fuel, vendor: fuel.vendor || undefined }).unwrap(), 'Fuel fill logged', onClose);
    if (action === 'operator') run(() => assign({ id, ...op, licence_no: op.licence_no || undefined }).unwrap(), 'Operator assigned', onClose);
    if (action === 'job') run(() => raise({ id, ...job, vendor: job.vendor || undefined }).unwrap(), job.type === 'breakdown' ? 'Breakdown reported — machine taken out of service' : 'Maintenance job raised', onClose);
    if (action === 'details') run(() => update({ id, ...det }).unwrap(), 'Details saved', onClose);
  };

  const titles: Record<Action, string> = { usage: 'Log daily usage', fuel: 'Log fuel fill', operator: 'Assign operator', job: 'Report breakdown / raise job', details: 'Machine details' };

  return (
    <Modal open onClose={onClose} title={`${titles[action]} · ${item.code}`} width="max-w-lg">
      <form onSubmit={submit} className="space-y-4">
        {action === 'usage' && (
          <>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Date"><Input type="date" max={today()} required value={usage.log_date} onChange={(e) => setUsage({ ...usage, log_date: e.target.value })} /></Field>
              <Field label={`Start (${unit})`}><Input type="number" step="0.1" min={item.current_meter} value={usage.start_meter} onChange={(e) => setUsage({ ...usage, start_meter: Number(e.target.value) })} /></Field>
              <Field label={`End (${unit})`}><Input type="number" step="0.1" min={usage.start_meter} required value={usage.end_meter || ''} onChange={(e) => setUsage({ ...usage, end_meter: Number(e.target.value) })} /></Field>
            </div>
            <p className="text-xs text-[--steel]">Worked: <strong>{formatQty(Math.max(0, usage.end_meter - usage.start_meter))} {unit}</strong></p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Idle hours"><Input type="number" step="0.5" min={0} max={24} value={usage.idle_hours || ''} onChange={(e) => setUsage({ ...usage, idle_hours: Number(e.target.value) })} /></Field>
              <Field label="Operator"><Input value={usage.operator_name} onChange={(e) => setUsage({ ...usage, operator_name: e.target.value })} /></Field>
            </div>
            <Field label="Work done"><Input value={usage.work_description} onChange={(e) => setUsage({ ...usage, work_description: e.target.value })} /></Field>
          </>
        )}
        {action === 'fuel' && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date"><Input type="date" max={today()} required value={fuel.log_date} onChange={(e) => setFuel({ ...fuel, log_date: e.target.value })} /></Field>
            <Field label={`Meter (${unit})`}><Input type="number" step="0.1" min={item.current_meter} value={fuel.meter_reading} onChange={(e) => setFuel({ ...fuel, meter_reading: Number(e.target.value) })} /></Field>
            <Field label={item.fuel_type === 'electric' ? 'Energy (kWh)' : 'Litres'}><Input type="number" step="0.01" min={0.01} required value={fuel.quantity || ''} onChange={(e) => setFuel({ ...fuel, quantity: Number(e.target.value) })} /></Field>
            <Field label="Rate"><Input type="number" step="0.01" min={0.01} required value={fuel.rate || ''} onChange={(e) => setFuel({ ...fuel, rate: Number(e.target.value) })} /></Field>
            <div className="col-span-2"><Field label="Pump / vendor"><Input value={fuel.vendor} onChange={(e) => setFuel({ ...fuel, vendor: e.target.value })} /></Field></div>
            <p className="col-span-2 text-xs text-[--steel]">Amount: <strong>₹{(fuel.quantity * fuel.rate).toFixed(2)}</strong></p>
          </div>
        )}
        {action === 'operator' && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Operator name"><Input required value={op.operator_name} onChange={(e) => setOp({ ...op, operator_name: e.target.value })} /></Field>
            <Field label="Licence no."><Input value={op.licence_no} onChange={(e) => setOp({ ...op, licence_no: e.target.value })} /></Field>
            <Field label="From"><Input type="date" required value={op.from_date} onChange={(e) => setOp({ ...op, from_date: e.target.value })} /></Field>
          </div>
        )}
        {action === 'job' && (
          <>
            <Field label="Type">
              <Select value={job.type} onChange={(e) => setJob({ ...job, type: e.target.value as JobType })}>
                <option value="breakdown">Breakdown (stops the machine)</option>
                <option value="corrective">Corrective repair</option>
                <option value="preventive">Preventive service</option>
              </Select>
            </Field>
            <Field label="What's wrong / what's needed"><Textarea rows={3} required value={job.description} onChange={(e) => setJob({ ...job, description: e.target.value })} /></Field>
            <Field label="Service vendor"><Input value={job.vendor} onChange={(e) => setJob({ ...job, vendor: e.target.value })} /></Field>
          </>
        )}
        {action === 'details' && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Registration no."><Input value={det.registration_no} onChange={(e) => setDet({ ...det, registration_no: e.target.value.toUpperCase() })} /></Field>
            <Field label="Make / model"><Input value={det.make_model} onChange={(e) => setDet({ ...det, make_model: e.target.value })} /></Field>
            <Field label="Fuel">
              <Select value={det.fuel_type} onChange={(e) => setDet({ ...det, fuel_type: e.target.value as FleetItem['fuel_type'] })}>
                {['diesel', 'petrol', 'electric', 'none'].map((x) => <option key={x} value={x}>{x}</option>)}
              </Select>
            </Field>
            <Field label="Meter">
              <Select value={det.meter_unit} onChange={(e) => setDet({ ...det, meter_unit: e.target.value as FleetItem['meter_unit'] })}>
                <option value="hours">Hour meter</option>
                <option value="km">Odometer (km)</option>
              </Select>
            </Field>
            <Field label="Current reading"><Input type="number" step="0.1" min={0} value={det.current_meter} onChange={(e) => setDet({ ...det, current_meter: Number(e.target.value) })} /></Field>
          </div>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>Save</Button>
        </div>
      </form>
    </Modal>
  );
}

export function FleetPanel() {
  const { canLog, canMaintain } = useEquipmentOpsPermissions();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [active, setActive] = useState<{ item: FleetItem; action: Action } | null>(null);
  const { data, isLoading, isError } = useGetFleetQuery({ status, search: search || undefined });
  const counts = (data?.data ?? []).reduce<Record<string, number>>((acc, i) => ({ ...acc, [i.status]: (acc[i.status] ?? 0) + 1 }), {});

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <div className="flex gap-2">
          <Input placeholder="Search code, name, reg. no…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {['available', 'in_use', 'maintenance', 'retired'].map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
          </Select>
        </div>
        <div className="flex gap-2">
          {Object.entries(counts).map(([s, n]) => <Badge key={s} tone={STATUS_TONE[s as FleetItem['status']]}>{humanize(s)}: {n}</Badge>)}
        </div>
      </div>
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load the fleet." /> : !data?.data.length ? (
        <EmptyState title="No equipment" hint="Add machines in the Equipment register first." />
      ) : (
        <Table>
          <Thead><tr><Th>Machine</Th><Th>Reg. no.</Th><Th>Status</Th><Th>Project</Th><Th>Operator</Th><Th>Meter</Th><Th>Open jobs</Th><Th /></tr></Thead>
          <Tbody>
            {data.data.map((m) => (
              <Tr key={m.id}>
                <Td>
                  <span className="font-mono text-xs text-[--steel] mr-2">{m.code}</span>{m.name}
                  {m.make_model && <span className="block text-xs text-[--steel]">{m.make_model}</span>}
                </Td>
                <Td className="font-mono text-xs">{m.registration_no ?? '—'}</Td>
                <Td><Badge tone={STATUS_TONE[m.status]}>{humanize(m.status)}</Badge></Td>
                <Td>{m.project?.name ?? '—'}</Td>
                <Td>{m.operator?.name ?? '—'}</Td>
                <Td className="font-mono">{formatQty(m.current_meter)} {m.meter_unit === 'hours' ? 'h' : 'km'}</Td>
                <Td>{m.open_jobs ? <Badge tone="rust">{m.open_jobs}</Badge> : '—'}</Td>
                <Td className="text-right whitespace-nowrap">
                  {canLog && m.status !== 'retired' && (
                    <>
                      <Button variant="ghost" onClick={() => setActive({ item: m, action: 'usage' })}>Usage</Button>
                      {m.fuel_type !== 'none' && <Button variant="ghost" onClick={() => setActive({ item: m, action: 'fuel' })}>Fuel</Button>}
                      <Button variant="ghost" onClick={() => setActive({ item: m, action: 'operator' })}>Operator</Button>
                    </>
                  )}
                  {canMaintain && <Button variant="danger" onClick={() => setActive({ item: m, action: 'job' })}>Breakdown</Button>}
                  {canLog && <Button variant="ghost" onClick={() => setActive({ item: m, action: 'details' })}>Details</Button>}
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}
      {active && <ActionModal key={`${active.item.id}-${active.action}`} item={active.item} action={active.action} onClose={() => setActive(null)} />}
    </div>
  );
}
