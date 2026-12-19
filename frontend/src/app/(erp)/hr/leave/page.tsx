import React from 'react';
import { HrCollectionPage } from '@/components/hr/HrCollectionPage';

export default function LeavePage() {
  return (
    <HrCollectionPage
      title="Leave Management"
      subtitle="Annual, Sick, Emergency & Unpaid leave requests with Approve / Reject"
      endpoint="/api/hr/leave"
      addLabel="New Leave Request"
      enableLeaveActions
      columns={[
        { key: 'employeeName', label: 'Employee' },
        { key: 'leaveType', label: 'Leave Type' },
        { key: 'startDate', label: 'From' },
        { key: 'endDate', label: 'To' },
        { key: 'status', label: 'Status' }
      ]}
      fields={[
        { key: 'employeeName', label: 'Employee Name', required: true },
        { key: 'leaveType', label: 'Leave Type', type: 'select', options: ['Annual', 'Sick', 'Emergency', 'Unpaid'] },
        { key: 'startDate', label: 'From Date', type: 'date' },
        { key: 'endDate', label: 'To Date', type: 'date' }
      ]}
    />
  );
}
