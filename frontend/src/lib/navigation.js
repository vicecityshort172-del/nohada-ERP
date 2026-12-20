// Exact ERP Sidebar navigation structure matching legacy frontend/index.html

export const SIDEBAR_SECTIONS = [
  {
    id: 'root',
    items: [
      { id: 'dashboard', href: '/erp', label: 'Dashboard', icon: 'LayoutGrid' }
    ]
  },
  {
    id: 'reception',
    heading: 'RECEPTION & ONBOARDING',
    group: { label: 'Reception Desk', icon: 'Inbox' },
    tree: [
      { id: 'rec-overview', href: '/erp/reception', label: 'Overview', icon: 'LayoutDashboard' },
      { id: 'rec-new', href: '/erp/reception/new', label: 'New Entry', icon: 'PlusCircle' },
      { id: 'rec-files', href: '/erp/reception/files', label: 'Entry Files', icon: 'FileText' }
    ]
  },
  {
    id: 'operations',
    heading: 'OPERATIONS & CLEARING',
    groups: [
      {
        label: 'Job Files',
        icon: 'ClipboardList',
        tree: [
          { id: 'newjob', href: '/erp/jobs/new', label: 'New Job File', icon: 'FilePlus2' },
          { id: 'jobs', href: '/erp/jobs', label: 'Job Files Registry', icon: 'History' }
        ]
      },
      {
        label: 'Djibouti & Customs',
        icon: 'Ship',
        tree: [
          { id: 'shipment', href: '/erp/customs/shipment', label: 'Shipment & Cargo Details', icon: 'PackageSearch' },
          { id: 'dj', href: '/erp/customs/dj-costs', label: 'Djibouti Cost Sheet (ONLY DJ)', icon: 'FileSpreadsheet' },
          { id: 'tax', href: '/erp/customs/tax', label: 'Customs Tax Estimator', icon: 'Calculator' }
        ]
      }
    ],
    items: [
      { id: 'cockpit', href: '/erp/jobs/cockpit', label: 'File Cockpit', icon: 'SlidersHorizontal' }
    ]
  },
  {
    id: 'hr-core',
    heading: 'HR — CORE & STRUCTURE',
    items: [
      { id: 'hr-overview', href: '/erp/hr', label: 'HR Overview', icon: 'UserCog' },
      { id: 'hr-employees', href: '/erp/hr/employees', label: 'Employees', icon: 'Users' },
      { id: 'hr-contracts', href: '/erp/hr/contracts', label: 'Contracts', icon: 'FileText' },
      { id: 'hr-grades', href: '/erp/hr/grades', label: 'Grade & Level', icon: 'Award' },
      { id: 'hr-allowances', href: '/erp/hr/allowances', label: 'Allowance Types', icon: 'Layers' },
      { id: 'hr-departments', href: '/erp/hr/departments', label: 'Departments', icon: 'Network' }
    ]
  },
  {
    id: 'hr-attendance',
    heading: 'HR — ATTENDANCE & LEAVE',
    items: [
      { id: 'hr-attendance', href: '/erp/hr/attendance', label: 'Attendance', icon: 'CalendarCheck' },
      { id: 'hr-overtime', href: '/erp/hr/overtime', label: 'Overtime (OT)', icon: 'Clock' },
      { id: 'hr-absences', href: '/erp/hr/absences', label: 'Absence Tracking', icon: 'UserX' },
      { id: 'hr-leave', href: '/erp/hr/leave', label: 'Leave Management', icon: 'CalendarDays' }
    ]
  },
  {
    id: 'finance',
    heading: 'FINANCE',
    items: [
      { id: 'finance-overview', href: '/erp/finance', label: 'Finance Overview', icon: 'PieChart' },
      { id: 'finance-desk', href: '/erp/finance/desk', label: 'File Ref Finance Desk', icon: 'FolderKanban' },
      { id: 'hr-payroll-batch', href: '/erp/hr/payroll', label: 'Payroll (Batch / Ind.)', icon: 'Banknote' },
      { id: 'pettycash', href: '/erp/finance/petty-cash', label: 'Petty Cash (GEBI/WOCHI)', icon: 'Wallet' },
      { id: 'cpo', href: '/erp/finance/cpo', label: 'CPO Guarantees', icon: 'ShieldCheck' },
      { id: 'clients', href: '/erp/finance/clients', label: 'Client Accounts', icon: 'Users' },
      { id: 'invoices', href: '/erp/finance/invoices', label: 'Client Invoices', icon: 'Receipt' }
    ]
  },
  {
    id: 'transport',
    heading: 'INLAND TRANSPORT',
    tree: [
      { id: 'newtransport', href: '/erp/transport/new', label: 'New Truck Dispatch', icon: 'PlusCircle' },
      { id: 'transport', href: '/erp/transport', label: 'Fleet & Waybills', icon: 'Truck' }
    ]
  },
  {
    id: 'admin',
    heading: 'ADMIN & REPORTS',
    items: [
      { id: 'chat', href: '/erp/chat', label: 'Internal Staff Chat', icon: 'MessageSquare', showUnread: true },
      { id: 'reports', href: '/erp/admin/reports', label: 'Reports, Export & Import', icon: 'BarChart3' },
      { id: 'roles', href: '/erp/admin/roles', label: 'Staff Accounts & Roles', icon: 'UsersRound' }
    ]
  }
];
