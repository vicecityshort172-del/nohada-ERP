import React from 'react';
import { HrCollectionPage } from '@/components/hr/HrCollectionPage';

export default function GradesPage() {
  return (
    <HrCollectionPage
      title="Grade & Level"
      subtitle="Salary bands and annual leave entitlements by job grade"
      endpoint="/api/hr/grades"
      columns={[
        { key: 'name', label: 'Grade Name' },
        { key: 'minSalary', label: 'Min Salary (ETB)' },
        { key: 'maxSalary', label: 'Max Salary (ETB)' },
        { key: 'leaveDays', label: 'Annual Leave (Days)' }
      ]}
    />
  );
}
