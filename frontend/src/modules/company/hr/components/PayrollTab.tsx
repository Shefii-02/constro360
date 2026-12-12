import { toast } from 'react-toastify';
import { rtkErrorMessage } from '../../shared/utils/rtkError';
import { useState } from 'react';
import { useFinalizePayrollMutation, useGeneratePayrollMutation, useGetMyPayslipsQuery, useGetPayrollRunQuery, useGetPayrollRunsQuery, usePayPayrollMutation } from '../api/hrApi';
import type { Payslip } from '../types/hr.types';
import { Badge, Button, EmptyState, ErrorState, Input, LoadingState, StatusBadge, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { KpiTile, fmtMonth } from '../../shared/components/charts/charts';
import { formatMoney, today } from '../../shared/utils/format';
import { runWithToast } from '../../finance/components/shared';

const n = (v: unknown) => Number(v ?? 0);

export function PayrollTab({ isAdmin }: { isAdmin: boolean }) {
  return isAdmin ? <AdminPayroll /> : <MyPayslips />;
}

function AdminPayroll() {
  const { data, isLoading, isError } = useGetPayrollRunsQuery();
  const [gen, genState] = useGeneratePayrollMutation();

  // A month with no attendance would deduct nearly all pay: the server asks for confirmation first.
  async function generate(confirmNoAttendance = false): Promise<void> {
    try {
      await gen({ month, confirm_no_attendance: confirmNoAttendance || undefined }).unwrap();
      toast.success(`Payroll generated for ${month}`);
    } catch (err) {
      const d = (err as { data?: { message?: string; requires_confirmation?: boolean } }).data;
      if (d?.requires_confirmation && !confirmNoAttendance && window.confirm(d.message ?? 'No attendance recorded. Run payroll anyway?')) return generate(true);
      toast.error(rtkErrorMessage(err));
    }
  }
  const [month, setMonth] = useState(today().slice(0, 7));
  const [openId, setOpenId] = useState<number | null>(null);
  const [mine, setMine] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input className="w-44" type="month" value={month} max={today().slice(0, 7)} onChange={(e) => setMonth(e.target.value)} />
        <Button disabled={genState.isLoading} onClick={() => generate()}>Generate / recalculate</Button>
        <Button variant="secondary" onClick={() => setMine((v) => !v)}>{mine ? 'Run list' : 'My payslips'}</Button>
        <p className="text-xs text-[--steel] ml-auto max-w-sm text-right">Uses attendance, approved leave, holidays and each person’s salary structure. For the current month, days not yet marked count as loss-of-pay until attendance is recorded.</p>
      </div>
      {mine ? <MyPayslips /> : isLoading ? <LoadingState /> : isError ? <ErrorState message="Payroll is available to HR admins." /> : !data?.data.length ? <EmptyState title="No payroll runs yet" hint="Set salary structures on employee profiles, then generate a run." /> : (
        <Table>
          <Thead><tr><Th>Month</Th><Th>Employees</Th><Th>Gross</Th><Th>Deductions</Th><Th>Net pay</Th><Th>Status</Th><Th /></tr></Thead>
          <Tbody>{data.data.map((r) => (
            <Tr key={r.id}><Td>{fmtMonth(r.month)}</Td><Td>{r.employees}</Td><Td>{formatMoney(n(r.total_gross))}</Td><Td>{formatMoney(n(r.total_deductions))}</Td><Td className="font-medium">{formatMoney(n(r.total_net))}</Td>
              <Td><StatusBadge status={r.status === 'finalized' ? 'approved' : r.status} /></Td><Td><button className="text-xs text-[--navy] font-medium" onClick={() => setOpenId(r.id)}>Open</button></Td></Tr>
          ))}</Tbody>
        </Table>
      )}
      {openId !== null && <RunModal id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}

function RunModal({ id, onClose }: { id: number; onClose: () => void }) {
  const { data, isLoading } = useGetPayrollRunQuery(id);
  const [fin] = useFinalizePayrollMutation();
  const [pay] = usePayPayrollMutation();
  const [slip, setSlip] = useState<Payslip | null>(null);
  const run = data?.data;
  return (
    <Modal open onClose={onClose} title={run ? `Payroll — ${fmtMonth(run.month)}` : 'Payroll'} width="max-w-5xl">
      {isLoading || !run ? <LoadingState /> : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiTile label="Gross" value={formatMoney(n(run.total_gross))} /><KpiTile label="Deductions" value={formatMoney(n(run.total_deductions))} tone="warning" />
            <KpiTile label="Net pay" value={formatMoney(n(run.total_net))} tone="good" /><KpiTile label="Status" value={<span className="capitalize">{run.status}</span>} />
          </div>
          <div className="flex gap-2">
            {run.status === 'draft' && <Button onClick={() => { if (confirm('Finalize this run? It can no longer be recalculated.')) runWithToast(() => fin(id).unwrap(), 'Payroll finalized'); }}>Finalize</Button>}
            {run.status === 'finalized' && <Button onClick={() => runWithToast(() => pay(id).unwrap(), 'Marked as paid')}>Mark paid</Button>}
            <Button variant="secondary" onClick={() => window.print()}>Print</Button>
          </div>
          <div className="max-h-[50vh] overflow-auto">
            <Table>
              <Thead><tr><Th>Employee</Th><Th>Payable</Th><Th>LOP</Th><Th>OT h</Th><Th>Gross</Th><Th>PF</Th><Th>PT</Th><Th>TDS</Th><Th>LOP ded.</Th><Th>Net</Th><Th /></tr></Thead>
              <Tbody>{data.payslips.map((p) => (
                <Tr key={p.id}><Td>{p.employee}<span className="block text-xs text-[--steel]">{p.employee_code}</span></Td><Td>{n(p.payable_days)}</Td><Td className={n(p.lop_days) > 0 ? 'text-[--rust]' : ''}>{n(p.lop_days)}</Td><Td>{n(p.overtime_hours)}</Td>
                  <Td>{formatMoney(n(p.gross))}</Td><Td>{formatMoney(n(p.pf))}</Td><Td>{formatMoney(n(p.professional_tax))}</Td><Td>{formatMoney(n(p.tds))}</Td><Td>{formatMoney(n(p.lop_deduction))}</Td><Td className="font-medium">{formatMoney(n(p.net_pay))}</Td>
                  <Td><button className="text-xs text-[--navy] font-medium" onClick={() => setSlip({ ...p, month: run.month })}>Payslip</button></Td></Tr>
              ))}</Tbody>
            </Table>
          </div>
          {!data.payslips.length && <p className="text-sm text-[--steel]">No payslips: no active employee has a salary structure effective in this month.</p>}
        </div>
      )}
      {slip && <PayslipModal p={slip} onClose={() => setSlip(null)} />}
    </Modal>
  );
}

function MyPayslips() {
  const { data, isLoading, isError } = useGetMyPayslipsQuery();
  const [slip, setSlip] = useState<Payslip | null>(null);
  if (isLoading) return <LoadingState />;
  if (isError) return <ErrorState message="Could not load your payslips." />;
  if (!data?.data.length) return <EmptyState title="No payslips yet" hint="Payslips appear here once HR finalizes a payroll run." />;
  return (
    <>
      <Table>
        <Thead><tr><Th>Month</Th><Th>Gross</Th><Th>Deductions</Th><Th>Net pay</Th><Th>Status</Th><Th /></tr></Thead>
        <Tbody>{data.data.map((p) => <Tr key={p.id}><Td>{fmtMonth(p.month!)}</Td><Td>{formatMoney(n(p.gross))}</Td><Td>{formatMoney(n(p.total_deductions))}</Td><Td className="font-medium">{formatMoney(n(p.net_pay))}</Td><Td><Badge tone={p.status === 'paid' ? 'green' : 'amber'}>{p.status}</Badge></Td><Td><button className="text-xs text-[--navy] font-medium" onClick={() => setSlip(p)}>View</button></Td></Tr>)}</Tbody>
      </Table>
      {slip && <PayslipModal p={slip} onClose={() => setSlip(null)} />}
    </>
  );
}

function PayslipModal({ p, onClose }: { p: Payslip; onClose: () => void }) {
  const Row = ({ l, v, b }: { l: string; v: number; b?: boolean }) => <div className={`flex justify-between py-1.5 ${b ? 'font-semibold border-t border-[--line] mt-1 pt-2' : ''}`}><span>{l}</span><span>{formatMoney(v)}</span></div>;
  return (
    <Modal open onClose={onClose} title={`Payslip — ${p.month ? fmtMonth(p.month) : ''}`} width="max-w-lg">
      <div className="space-y-4 text-[13.5px]">
        {p.employee && <div><b>{p.employee}</b> <span className="text-[--steel]">{p.employee_code}</span></div>}
        <p className="text-xs text-[--steel]">Payable days {n(p.payable_days)} of {n(p.days_in_month)} · LOP {n(p.lop_days)} · Overtime {n(p.overtime_hours)} h</p>
        <div className="grid grid-cols-2 gap-6">
          <div><h4 className="text-[11px] font-mono uppercase text-[--steel] mb-1">Earnings</h4><Row l="Basic" v={n(p.basic)} /><Row l="HRA" v={n(p.hra)} /><Row l="Allowances" v={n(p.allowances)} /><Row l="Overtime" v={n(p.overtime_pay)} /><Row l="Gross" v={n(p.gross)} b /></div>
          <div><h4 className="text-[11px] font-mono uppercase text-[--steel] mb-1">Deductions</h4><Row l="Provident fund" v={n(p.pf)} /><Row l="Professional tax" v={n(p.professional_tax)} /><Row l="TDS" v={n(p.tds)} /><Row l="Loss of pay" v={n(p.lop_deduction)} /><Row l="Total" v={n(p.total_deductions)} b /></div>
        </div>
        <div className="bg-[--green-bg] text-[--green] rounded-lg px-4 py-3 flex justify-between font-display text-lg font-bold"><span>Net pay</span><span>{formatMoney(n(p.net_pay))}</span></div>
      </div>
    </Modal>
  );
}
