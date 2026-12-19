import React from 'react';
import { HrCollectionPage } from '@/components/hr/HrCollectionPage';

export default function ContractsPage() {
  return (
    <HrCollectionPage
      title="Contracts"
      subtitle="Manage permanent, fixed-term, and per-job employee contracts"
      endpoint="/api/hr/contracts"
      columns={[
        { key: 'employeeName', label: 'Employee' },
        { key: 'contractType', label: 'Type' },
        { key: 'startDate', label: 'Start Date' },
        { key: 'endDate', label: 'End Date' },
        { key: 'status', label: 'Status' }
      ]}
    />
  );
}
