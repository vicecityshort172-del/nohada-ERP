import React from 'react';
import { HrCollectionPage } from '@/components/hr/HrCollectionPage';

export default function AllowancesPage() {
  return (
    <HrCollectionPage
      title="Allowance Types"
      subtitle="Transport, housing, port per-diem & phone allowances"
      endpoint="/api/hr/allowances"
      columns={[
        { key: 'name', label: 'Allowance Type' },
        { key: 'employeeName', label: 'Assigned To' },
        { key: 'amount', label: 'Amount (ETB)' },
        { key: 'taxable', label: 'Taxable' }
      ]}
    />
  );
}
