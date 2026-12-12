import { useState } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../../../../store';
import { NotAvailableState, PageHeader } from '../../shared/components/ui';
import { HrDashboardTab } from '../components/HrDashboardTab';
import { EmployeesTab } from '../components/EmployeesTab';
import { AttendanceTab } from '../components/AttendanceTab';
import { LeaveTab } from '../components/LeaveTab';
import { PayrollTab } from '../components/PayrollTab';
import { RecruitmentTab } from '../components/RecruitmentTab';
import { PerformanceTab } from '../components/PerformanceTab';
import { LiveTrackingTab } from '../components/LiveTrackingTab';
import { SetupTab } from '../components/SetupTab';
import { useUserRoles } from '../hooks/useUserRoles';

type Tab = 'dashboard' | 'employees' | 'attendance' | 'tracking' | 'leave' | 'payroll' | 'recruitment' | 'performance' | 'setup';

export function HrPage() {
  const enabled = useSelector((s: RootState) => s.featureAccess.modules['HR'] === true);
  const { isHrAdmin, isManager } = useUserRoles();
  const [tab, setTab] = useState<Tab>(isHrAdmin ? 'dashboard' : 'attendance');

  if (!enabled) return <NotAvailableState feature="HR & Staff Tracking" />;

  const tabs: { key: Tab; label: string; show: boolean }[] = [
    { key: 'dashboard', label: 'Dashboard', show: isHrAdmin },
    { key: 'employees', label: 'Employees', show: true },
    { key: 'attendance', label: 'Attendance', show: true },
    { key: 'tracking', label: 'Live tracking', show: isHrAdmin || isManager },
    { key: 'leave', label: 'Leave', show: true },
    { key: 'payroll', label: isHrAdmin ? 'Payroll' : 'My payslips', show: true },
    { key: 'recruitment', label: 'Recruitment', show: isHrAdmin },
    { key: 'performance', label: 'Performance', show: true },
    { key: 'setup', label: 'Setup', show: isHrAdmin },
  ];
  const visible = tabs.filter((t) => t.show);
  const active = visible.some((t) => t.key === tab) ? tab : visible[0].key;

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <PageHeader title="HR & Staff" subtitle="People, attendance with GPS, leave, payroll, hiring, performance and live field-staff tracking." />
      <div className="flex gap-1 border-b border-[--line] overflow-x-auto">
        {visible.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors ${active === t.key ? 'border-[--navy] text-[--navy] font-medium' : 'border-transparent text-[--steel] hover:text-[--ink]'}`}>{t.label}</button>
        ))}
      </div>
      {active === 'dashboard' && <HrDashboardTab onTab={(k) => setTab(k as Tab)} />}
      {active === 'employees' && <EmployeesTab isAdmin={isHrAdmin} />}
      {active === 'attendance' && <AttendanceTab isAdmin={isHrAdmin} />}
      {active === 'tracking' && <LiveTrackingTab />}
      {active === 'leave' && <LeaveTab canApprove={isHrAdmin || isManager} />}
      {active === 'payroll' && <PayrollTab isAdmin={isHrAdmin} />}
      {active === 'recruitment' && <RecruitmentTab />}
      {active === 'performance' && <PerformanceTab isAdmin={isHrAdmin} />}
      {active === 'setup' && <SetupTab />}
    </div>
  );
}
