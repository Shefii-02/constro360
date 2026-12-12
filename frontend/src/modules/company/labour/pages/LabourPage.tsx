import { useState } from 'react';
import { LabourerList } from '../components/LabourerList';
import { AttendanceForm } from '../components/AttendanceForm';
import { useLabourPermissions } from '../hooks/useLabourPermissions';
import { Button, NotAvailableState, PageHeader } from '../../shared/components/ui';

export function LabourPage({ projectId }: { projectId: number }) {
  const { canViewLabourers, canMarkAttendance } = useLabourPermissions();
  const [showAttendance, setShowAttendance] = useState(false);

  if (!canViewLabourers) return <NotAvailableState feature="Labour Management" />;

  return (
    <div className="p-6 lg:p-8 space-y-5 ">
      <PageHeader
        title="Labour"
        subtitle="Labourers marked present on this project, and daily attendance."
        action={
          canMarkAttendance && (
            <Button variant={showAttendance ? 'secondary' : 'primary'} onClick={() => setShowAttendance((v) => !v)}>
              {showAttendance ? 'Close' : 'Mark Attendance'}
            </Button>
          )
        }
      />

      {showAttendance && canMarkAttendance && <AttendanceForm projectId={projectId} onSaved={() => setShowAttendance(false)} />}

      <LabourerList projectId={projectId} />
    </div>
  );
}
