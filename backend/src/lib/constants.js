const DEFAULT_STAFF_USERS = [
  { username: 'admin', password: process.env.ADMIN_PASSWORD || 'nohada2026', displayName: 'Imran (Director / Admin)', role: 'ADMIN' },
  { username: 'reception', password: process.env.REC_PASSWORD || 'rec2026', displayName: 'Reception Desk Team', role: 'RECEPTION' },
  { username: 'operations', password: process.env.OPS_PASSWORD || 'ops2026', displayName: 'Sofia (Operations & Clearing)', role: 'OPERATIONS' },
  { username: 'hr', password: process.env.HR_PASSWORD || 'hr2026', displayName: 'HR & Workforce Manager', role: 'HR' },
  { username: 'finance', password: process.env.FIN_PASSWORD || 'fin2026', displayName: 'Semira / Hayat (Finance)', role: 'FINANCE' },
  { username: 'transport', password: process.env.TRANS_PASSWORD || 'trans2026', displayName: 'Inland Transport Fleet Team', role: 'TRANSPORT' }
];

const DEFAULT_SYSTEM_ROLES = [
  {
    code: 'ADMIN',
    name: 'Director / Administrator',
    isSystem: true,
    permissions: null
  },
  {
    code: 'RECEPTION',
    name: 'Reception Desk Team',
    isSystem: true,
    permissions: ['nav-dashboard', 'nav-my-portal', 'nav-rec-overview', 'nav-rec-new', 'nav-rec-files']
  },
  {
    code: 'OPERATIONS',
    name: 'Operations & Clearing Specialist',
    isSystem: true,
    permissions: ['nav-dashboard', 'nav-my-portal', 'nav-jobs', 'nav-newjob', 'nav-cockpit', 'nav-dj', 'nav-tax']
  },
  {
    code: 'HR',
    name: 'HR & Workforce Manager',
    isSystem: true,
    permissions: ['nav-dashboard', 'nav-my-portal', 'nav-hr-overview', 'nav-hr-employees', 'nav-hr-contracts', 'nav-hr-grades', 'nav-hr-allowances', 'nav-hr-departments', 'nav-hr-roles', 'nav-hr-attendance', 'nav-hr-overtime', 'nav-hr-absences', 'nav-hr-leave', 'nav-hr-payroll-batch', 'nav-reminders']
  },
  {
    code: 'FINANCE',
    name: 'Finance & Treasury Officer',
    isSystem: true,
    permissions: ['nav-dashboard', 'nav-my-portal', 'nav-finance-overview', 'nav-hr-payroll-batch', 'nav-pettycash', 'nav-cpo', 'nav-clients', 'nav-invoices', 'nav-reminders']
  },
  {
    code: 'TRANSPORT',
    name: 'Inland Transport & Fleet Team',
    isSystem: true,
    permissions: ['nav-dashboard', 'nav-my-portal', 'nav-transport', 'nav-newtransport']
  },
  {
    code: 'EMPLOYEE',
    name: 'Staff / Employee Self-Service',
    isSystem: true,
    permissions: ['nav-my-portal', 'nav-chat']
  }
];

const DEFAULT_DEMO_CHAT_MESSAGES = [];

const ETHIOPIA_CUSTOMS_TARIFF_DATABASE = [
  {
    hsCode: '8471.30.00',
    descriptionAm: 'ተንቀሳቃሽ ዲጂታል አውቶማቲክ ዳታ ማቀናበሪያ ማሽኖች (ላፕቶፕ/ፓልምቶፕ)',
    descriptionEn: 'Portable digital automatic data processing machines (Laptops/Palmtops)',
    duty: 0,
    excise: 0,
    surtax: 10,
    socialWelfare: 3,
    vat: 15,
    withholding: 3
  },
  {
    hsCode: '8703.80.00',
    descriptionAm: 'ለሰው ማጓጓዣ የሚያገለግሉ በኤሌክትሪክ ብቻ የሚሰሩ ተሽከርካሪዎች (EV Electric Motor Vehicles)',
    descriptionEn: 'Motor vehicles principally designed for transport of persons powered solely by electric motor (EVs)',
    duty: 0,
    excise: 0,
    surtax: 10,
    socialWelfare: 3,
    vat: 15,
    withholding: 3
  },
  {
    hsCode: '8429.51.00',
    descriptionAm: 'ፊት ለፊት ጭነት የሚጭኑ ትራክተሮችና ኤክስካቫተሮች (Front-end loader shovels / Excavators)',
    descriptionEn: 'Front-end loader shovels and mechanical excavators for construction & mining',
    duty: 5,
    excise: 0,
    surtax: 10,
    socialWelfare: 3,
    vat: 15,
    withholding: 3
  },
  {
    hsCode: '3926.90.90',
    descriptionAm: 'የፕላስቲክ ዕቃዎችና የኢንዱስትሪ መለዋወጫዎች (Articles of plastics & materials of other headings)',
    descriptionEn: 'Articles of plastics and articles of other materials of headings 3901 to 3914',
    duty: 30,
    excise: 0,
    surtax: 10,
    socialWelfare: 3,
    vat: 15,
    withholding: 3
  },
  {
    hsCode: '0901.11.00',
    descriptionAm: 'ያልተቆላ ቡና (Coffee, not roasted, not decaffeinated for export/import)',
    descriptionEn: 'Coffee, not roasted, not decaffeinated',
    duty: 10,
    excise: 0,
    surtax: 10,
    socialWelfare: 3,
    vat: 15,
    withholding: 3
  },
  {
    hsCode: '6203.42.00',
    descriptionAm: 'የወንዶችና የኪስ ልብሶች ከጥጥ የተሰሩ (Trousers, bib and brace overalls, breeches of cotton)',
    descriptionEn: "Men's or boys' trousers, bib and brace overalls, breeches and shorts of cotton",
    duty: 35,
    excise: 0,
    surtax: 10,
    socialWelfare: 3,
    vat: 15,
    withholding: 3
  },
  {
    hsCode: '8517.13.00',
    descriptionAm: 'ስማርት ፎኖችና የሴሉላር ኔትወርክ ስልኮች (Smartphones & cellular network telephones)',
    descriptionEn: 'Smartphones for cellular networks or for other wireless networks',
    duty: 30,
    excise: 10,
    surtax: 10,
    socialWelfare: 3,
    vat: 15,
    withholding: 3
  }
];

module.exports = {
  DEFAULT_STAFF_USERS,
  DEFAULT_SYSTEM_ROLES,
  DEFAULT_DEMO_CHAT_MESSAGES,
  ETHIOPIA_CUSTOMS_TARIFF_DATABASE
};
