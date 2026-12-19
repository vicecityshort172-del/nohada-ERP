import React from 'react';
import { HrCollectionPage } from '@/components/hr/HrCollectionPage';

export default function AttendancePage() {
  return (
    <HrCollectionPage
      title="Attendance Terminal"
      subtitle="Daily barcode check-in/out logs and roll-call status"
      endpoint="/api/hr/attendance"
      columns={[
        { key: 'date', label: 'Date' },
        { key: 'employeeCode', label: 'Code' },
        { key: 'employeeName', label: 'Employee' },
        { key: 'checkIn', label: 'Check-In' },
        { key: 'status', label: 'Status' }
      ]}
    />
  );
}
