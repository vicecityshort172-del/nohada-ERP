import React from 'react';
import { HrCollectionPage } from '@/components/hr/HrCollectionPage';

export default function LeavePage() {
  return (
    <HrCollectionPage
      title="Leave Management"
      subtitle="Annual, Sick, Emergency & Unpaid leave requests"
      endpoint="/api/hr/leave"
      columns={[
        { key: 'employeeName', label: 'Employee' },
        { key: 'leaveType', label: 'Leave Type' },
        { key: 'startDate', label: 'From' },
        { key: 'endDate', label: 'To' },
        { key: 'status', label: 'Status' }
      ]}
    />
  );
}
