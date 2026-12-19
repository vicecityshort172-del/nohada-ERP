import React from 'react';
import { HrCollectionPage } from '@/components/hr/HrCollectionPage';

export default function ContractsPage() {
  return (
    <HrCollectionPage
      title="Contracts"
      subtitle="Manage permanent, fixed-term, and per-job contracts"
      endpoint="/api/hr/contracts"
      addLabel="New Contract"
      columns={[
        { key: 'employeeName', label: 'Employee' },
        { key: 'contractType', label: 'Type' },
        { key: 'startDate', label: 'Start Date' },
        { key: 'endDate', label: 'End Date' },
        { key: 'status', label: 'Status' }
      ]}
      fields={[
        { key: 'employeeName', label: 'Employee Name', required: true },
        { key: 'contractType', label: 'Contract Type', type: 'select', options: ['Permanent', 'Fixed-Term', 'Per-Job'] },
        { key: 'startDate', label: 'Start Date', type: 'date' },
        { key: 'endDate', label: 'End Date', type: 'date' },
        { key: 'status', label: 'Status', type: 'select', options: ['ACTIVE', 'EXPIRED'] }
      ]}
    />
  );
}
