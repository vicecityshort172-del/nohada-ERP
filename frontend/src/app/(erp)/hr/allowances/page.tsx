import React from 'react';
import { HrCollectionPage } from '@/components/hr/HrCollectionPage';

export default function AllowancesPage() {
  return (
    <HrCollectionPage
      title="Allowance Types"
      subtitle="Transport, housing, port per-diem & phone allowances"
      endpoint="/api/hr/allowances"
      addLabel="Add Allowance Type"
      columns={[
        { key: 'name', label: 'Allowance Type' },
        { key: 'employeeName', label: 'Employee / Customer' },
        { key: 'amount', label: 'Amount (ETB)' },
        { key: 'taxable', label: 'Taxable' }
      ]}
      fields={[
        { key: 'name', label: 'Allowance Name (e.g. Transport, Housing)', required: true },
        { key: 'employeeName', label: 'Employee / Customer Name', required: true },
        { key: 'amount', label: 'Amount (ETB)', type: 'number', required: true },
        { key: 'taxable', label: 'Taxable?', type: 'select', options: ['NO', 'YES'] }
      ]}
    />
  );
}
