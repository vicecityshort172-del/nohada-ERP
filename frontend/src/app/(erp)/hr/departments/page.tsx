import React from 'react';
import { HrCollectionPage } from '@/components/hr/HrCollectionPage';

export default function DepartmentsPage() {
  return (
    <HrCollectionPage
      title="Departments"
      subtitle="Manage company departments and department heads"
      endpoint="/api/hr/departments"
      columns={[
        { key: 'name', label: 'Department Name' },
        { key: 'head', label: 'Department Head' },
        { key: 'description', label: 'Description' }
      ]}
    />
  );
}
