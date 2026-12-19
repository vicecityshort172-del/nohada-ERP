import React from 'react';
import { HrCollectionPage } from '@/components/hr/HrCollectionPage';

export default function OvertimePage() {
  return (
    <HrCollectionPage
      title="Overtime (OT)"
      subtitle="Ethiopian Labor Law overtime rates (1.5x, 1.75x, 2.0x, 2.5x)"
      endpoint="/api/hr/overtime"
      addLabel="Log Overtime"
      columns={[
        { key: 'date', label: 'Date' },
        { key: 'employeeName', label: 'Employee' },
        { key: 'hours', label: 'Hours' },
        { key: 'rateType', label: 'Multiplier' },
        { key: 'amount', label: 'Amount (ETB)' }
      ]}
      fields={[
        { key: 'employeeName', label: 'Employee Name', required: true },
        { key: 'date', label: 'Date', type: 'date' },
        { key: 'hours', label: 'Hours', type: 'number', defaultValue: '2' },
        { key: 'rateType', label: 'Multiplier', type: 'select', options: ['1.5', '1.75', '2.0', '2.5'] },
        { key: 'amount', label: 'Calculated Amount (ETB)', type: 'number' }
      ]}
    />
  );
}
