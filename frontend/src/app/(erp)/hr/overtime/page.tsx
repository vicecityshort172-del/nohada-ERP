import React from 'react';
import { HrCollectionPage } from '@/components/hr/HrCollectionPage';

export default function OvertimePage() {
  return (
    <HrCollectionPage
      title="Overtime (OT)"
      subtitle="Ethiopian Labor Law overtime rates (1.5x, 1.75x, 2.0x, 2.5x)"
      endpoint="/api/hr/overtime"
      columns={[
        { key: 'date', label: 'Date' },
        { key: 'employeeName', label: 'Employee' },
        { key: 'hours', label: 'Hours' },
        { key: 'rateType', label: 'Multiplier' },
        { key: 'amount', label: 'Amount (ETB)' }
      ]}
    />
  );
}
