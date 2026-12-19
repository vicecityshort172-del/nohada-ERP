import React from 'react';
import { HrCollectionPage } from '@/components/hr/HrCollectionPage';

export default function AbsencesPage() {
  return (
    <HrCollectionPage
      title="Absence Tracking"
      subtitle="Track excused and unexcused absences with payroll deduction flags"
      endpoint="/api/hr/absences"
      columns={[
        { key: 'date', label: 'Date' },
        { key: 'employeeName', label: 'Employee' },
        { key: 'type', label: 'Type' },
        { key: 'reason', label: 'Reason' }
      ]}
    />
  );
}
