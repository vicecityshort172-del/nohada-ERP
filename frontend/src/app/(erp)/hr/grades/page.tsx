import React from 'react';
import { HrCollectionPage } from '@/components/hr/HrCollectionPage';

export default function GradesPage() {
  return (
    <HrCollectionPage
      title="Grade & Level"
      subtitle="Define salary bands and annual leave entitlements by job grade"
      endpoint="/api/hr/grades"
      addLabel="Add Grade"
      columns={[
        { key: 'code', label: 'Code' },
        { key: 'title', label: 'Grade Title' },
        { key: 'minSalary', label: 'Min Salary (ETB)' },
        { key: 'maxSalary', label: 'Max Salary (ETB)' },
        { key: 'leaveDays', label: 'Annual Leave (Days)' }
      ]}
      fields={[
        { key: 'code', label: 'Grade Code (e.g. G-1)', required: true },
        { key: 'title', label: 'Grade Title', required: true },
        { key: 'minSalary', label: 'Min Salary (ETB)', type: 'number' },
        { key: 'maxSalary', label: 'Max Salary (ETB)', type: 'number' },
        { key: 'leaveDays', label: 'Annual Leave Days', type: 'number', defaultValue: '25' }
      ]}
    />
  );
}
