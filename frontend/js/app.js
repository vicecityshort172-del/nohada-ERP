// =============================================================================
// NOHADA TRADING PLC - ERP FRONTEND CLIENT LOGIC
// Matches Wise Digital Garage System UI Specification 1:1
// =============================================================================

// =============================================================================
// GLOBAL TOAST NOTIFICATION SYSTEM (Replaces native browser alert())
// =============================================================================
function showToast(message, type = 'info', duration = 4000) {
  const container = document.getElementById('toastContainer');
  if (!container) {
    console.log(`[${type.toUpperCase()}] ${message}`);
    return;
  }

  const toastId = 'toast_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);

  const icons = {
    success: '<svg class="w-5 h-5 text-emerald-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>',
    error: '<svg class="w-5 h-5 text-rose-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>',
    warning: '<svg class="w-5 h-5 text-amber-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>',
    info: '<svg class="w-5 h-5 text-sky-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>'
  };

  const borders = {
    success: 'border-emerald-200 bg-white text-slate-800 shadow-emerald-500/10',
    error: 'border-rose-200 bg-white text-slate-800 shadow-rose-500/10',
    warning: 'border-amber-200 bg-white text-slate-800 shadow-amber-500/10',
    info: 'border-sky-200 bg-white text-slate-800 shadow-sky-500/10'
  };

  const toast = document.createElement('div');
  toast.id = toastId;
  toast.className = `toast-enter pointer-events-auto flex items-center justify-between gap-3 p-3.5 rounded-xl border shadow-lg ${borders[type] || borders.info} text-xs font-semibold leading-snug`;

  toast.innerHTML = `
    <div class="flex items-center gap-2.5 min-w-0">
      ${icons[type] || icons.info}
      <span class="truncate">${message}</span>
    </div>
    <button onclick="dismissToast('${toastId}')" class="text-slate-400 hover:text-slate-600 p-1 rounded-lg shrink-0 transition">
      <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
    </button>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    dismissToast(toastId);
  }, duration);
}

function dismissToast(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('toast-enter');
  el.classList.add('toast-exit');
  setTimeout(() => {
    if (el.parentNode) el.parentNode.removeChild(el);
  }, 250);
}

// Override window.alert globally to use showToast
window.alert = function(msg) {
  let type = 'info';
  const str = String(msg || '');
  if (str.includes('✅') || str.toLowerCase().includes('success')) type = 'success';
  else if (str.includes('❌') || str.toLowerCase().includes('error') || str.toLowerCase().includes('failed')) type = 'error';
  else if (str.includes('⚠️') || str.toLowerCase().includes('warning') || str.toUpperCase().includes('REQUIRED') || str.toLowerCase().includes('please')) type = 'warning';

  const clean = str.replace(/[✅❌⚠️🎉ℹ️]/g, '').trim();
  showToast(clean, type);
};

const API_BASE = window.location.origin.includes('localhost') || window.location.origin.includes('127.0.0.1')
  ? ''
  : '';

let currentJobs = [];
let activeCockpitJob = null;
let currentTabFilter = 'all';

// Jobs Pagination State
let jobsCurrentPage = 1;
let jobsPageSize = 5;
let filteredJobsList = [];

// CPO Registry State & Pagination
let currentCpos = [];
let currentCpoBankFilter = 'ALL';
let currentCpoStatusFilter = 'ALL';
let cpoCurrentPage = 1;
let cpoPageSize = 5;
let cpoSearchTerm = '';
let cpoFilterBank = 'ALL';
let cpoFilterStatus = 'ALL';
let cpoFilterType = 'ALL';
let filteredCposList = [];

// Cockpit Internal Pagination
let cockpitDepositsPage = 1;
let cockpitDepositsPageSize = 5;
let cockpitExpensesPage = 1;
let cockpitExpensesPageSize = 5;

// Reusable Pagination Controls Renderer
function renderPaginationControls(containerId, currentPage, totalPages, onPageClickFnName) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '';

  const safeTotal = Math.max(1, Number(totalPages) || 1);
  const safeCurrent = Math.min(safeTotal, Math.max(1, Number(currentPage) || 1));

  const wrapper = document.createElement('div');
  wrapper.className = 'cinetix-pagination w-full';

  const info = document.createElement('span');
  info.className = 'text-xs font-medium text-slate-500';
  info.textContent = `Page ${safeCurrent} of ${safeTotal}`;
  wrapper.appendChild(info);

  const btnGroup = document.createElement('div');
  btnGroup.className = 'flex items-center gap-1.5 flex-wrap';

  // Previous Button
  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'cinetix-page-btn';
  prevBtn.textContent = 'Previous';
  prevBtn.disabled = safeCurrent <= 1;
  prevBtn.onclick = () => window[onPageClickFnName](safeCurrent - 1);
  btnGroup.appendChild(prevBtn);

  // Page numbers logic
  let startPage = Math.max(1, safeCurrent - 2);
  let endPage = Math.min(safeTotal, startPage + 4);
  if (endPage - startPage < 4) {
    startPage = Math.max(1, endPage - 4);
  }

  if (startPage > 1) {
    const firstBtn = document.createElement('button');
    firstBtn.type = 'button';
    firstBtn.className = 'cinetix-page-btn';
    firstBtn.textContent = '1';
    firstBtn.onclick = () => window[onPageClickFnName](1);
    btnGroup.appendChild(firstBtn);
    if (startPage > 2) {
      const dots = document.createElement('span');
      dots.className = 'px-1 text-slate-400 font-bold text-xs';
      dots.textContent = '…';
      btnGroup.appendChild(dots);
    }
  }

  for (let i = startPage; i <= endPage; i++) {
    const pageBtn = document.createElement('button');
    pageBtn.type = 'button';
    pageBtn.className = `cinetix-page-btn ${i === safeCurrent ? 'active' : ''}`;
    pageBtn.textContent = String(i);
    pageBtn.onclick = () => window[onPageClickFnName](i);
    btnGroup.appendChild(pageBtn);
  }

  if (endPage < safeTotal) {
    if (endPage < safeTotal - 1) {
      const dots = document.createElement('span');
      dots.className = 'px-1 text-slate-400 font-bold text-xs';
      dots.textContent = '…';
      btnGroup.appendChild(dots);
    }
    const lastBtn = document.createElement('button');
    lastBtn.type = 'button';
    lastBtn.className = 'cinetix-page-btn';
    lastBtn.textContent = String(safeTotal);
    lastBtn.onclick = () => window[onPageClickFnName](safeTotal);
    btnGroup.appendChild(lastBtn);
  }

  // Next Button
  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'cinetix-page-btn';
  nextBtn.textContent = 'Next';
  nextBtn.disabled = safeCurrent >= safeTotal;
  nextBtn.onclick = () => window[onPageClickFnName](safeCurrent + 1);
  btnGroup.appendChild(nextBtn);

  wrapper.appendChild(btnGroup);
  container.appendChild(wrapper);
}

// Re-run lucide icons on updates
function refreshIcons() {
  if (window.lucide) {
    setTimeout(() => lucide.createIcons(), 50);
  }
}

// -----------------------------------------------------------------------------
// 1. DASHBOARD & STATS LOADER
// -----------------------------------------------------------------------------
async function loadDashboardData() {
  try {
    // Fetch system KPIs
    const statsRes = await fetch('/api/stats');
    if (statsRes.ok) {
      const stats = await statsRes.json();
      const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
      const setHtml = (id, val) => { const el = document.getElementById(id); if (el) el.innerHTML = val; };

      setText('kpiActiveFiles', stats.activeJobFiles || 0);
      setText('kpiActiveSub', stats.activeCount || 0);
      setText('kpiClearedSub', stats.clearedCount || 0);

      const cpoVal = Number(stats.totalCpoGuarantees || 0);
      const cpoDisplay = cpoVal >= 1000000
        ? `${(cpoVal / 1000000).toFixed(2)}M <span class="text-xs font-bold">ETB</span>`
        : `${cpoVal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span class="text-xs font-bold">ETB</span>`;
      setHtml('kpiCpoTotal', cpoDisplay);
      setText('kpiCpoHeld', stats.cpoHeldCount || 0);
      setText('kpiCpoReturned', stats.cpoReturnedCount || 0);

      setText('cpoHeldCardCount', `${stats.cpoHeldCount || 0} Held Guarantees`);
      setText('cpoReturnedCardCount', `${stats.cpoReturnedCount || 0} Returned`);

      setText('kpiTransitTotal', stats.containersInTransit || 0);
      const bdEl = document.getElementById('kpiTransitBreakdown');
      if (bdEl) {
        bdEl.innerHTML = `<span class="text-slate-700 font-bold">${stats.transitMojo || 0} Mojo</span> • <span>${stats.transitNaz || 0} NAZ</span> • <span>${stats.transitKality || 0} Kality</span> • <span>${stats.transitDjibouti || 0} Djibouti</span>`;
      }
      setText('kpiTotalDisbursed', `ETB ${Number(stats.totalDisbursed || 0).toLocaleString()}`);

      const pcBalFmt = `${Number(stats.pettyCashBalance || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
      setText('kpiPettyCashBalance', pcBalFmt);
      setText('kpiTrucksInTransit', stats.trucksInTransit || 0);
      setText('kpiTransportDue', `${Number(stats.transportBalanceDueEtb || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`);

      // Live updates for the 8 Dashboard KPI cards
      setText('statActiveJobs', stats.activeCount || 0);
      setText('statClearedConsignments', stats.clearedCount || 0);
      setText('statTransitContainers', stats.containersInTransit || 0);
      setHtml('statTotalCpo', `${cpoVal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span class="text-xs font-medium text-slate-400">ETB</span>`);
      setText('statCpoHeldBadge', `${stats.cpoHeldCount || 0} Held`);
      setText('statReceptionBookings', stats.receptionCount || 0);
      setText('statTruckDispatches', stats.trucksInTransit || 0);
      setHtml('statPettyCash', `${Number(stats.pettyCashBalance || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span class="text-xs font-medium text-slate-400">ETB</span>`);
      setText('statClientsCount', stats.clientsCount || 0);
    }

    // Fetch live daily FX exchange rates for 4 currencies
    try {
      const fxRes = await fetch('/api/fx/rates');
      if (fxRes.ok) {
        const fxData = await fxRes.json();
        const r = fxData.rates || {};
        if (document.getElementById('fxRateUsd')) document.getElementById('fxRateUsd').textContent = r.USD ? Number(r.USD).toFixed(3) : '—';
        if (document.getElementById('fxRateDjf')) document.getElementById('fxRateDjf').textContent = r.DJF ? Number(r.DJF).toFixed(3) : '—';
        if (document.getElementById('fxRateCny')) document.getElementById('fxRateCny').textContent = r.CNY ? Number(r.CNY).toFixed(3) : '—';
      }
    } catch (e) {}

    // Fetch real-time Till Date / Demurrage Alerts (no fake data)
    const alertsRes = await fetch('/api/alerts');
    const alertsContainer = document.getElementById('dashboardAlertsContainer');
    if (alertsRes.ok && alertsContainer) {
      const alerts = await alertsRes.json();
      if (!Array.isArray(alerts) || alerts.length === 0) {
        alertsContainer.innerHTML = '';
      } else {
        alertsContainer.innerHTML = alerts.slice(0, 3).map(a => `
          <div class="bg-amber-50/90 border ${a.status === 'CRITICAL' ? 'border-rose-300 bg-rose-50/90 text-rose-900' : 'border-amber-200 text-amber-900'} rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
            <div class="flex items-center gap-3">
              <div class="w-8 h-8 rounded-lg ${a.status === 'CRITICAL' ? 'bg-rose-200/60 text-rose-800' : 'bg-amber-200/60 text-amber-900'} flex items-center justify-center flex-shrink-0">
                <i data-lucide="alert-triangle" class="w-4 h-4"></i>
              </div>
              <div class="text-xs">
                <span class="font-bold uppercase tracking-wider">${a.status === 'CRITICAL' ? 'Urgent Demurrage Alert:' : 'Demurrage Alert:'}</span>
                <span class="ml-1"><strong>${a.fileRef}</strong> (${a.consignee}) ${a.container ? `· Container <strong>${a.container}</strong>` : ''} — ${a.message}</span>
              </div>
            </div>
            <button onclick="loadJobCockpit('${a.jobId}')" class="bg-slate-900 hover:bg-black text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg whitespace-nowrap shadow-xs transition cursor-pointer">
              Review File
            </button>
          </div>
        `).join('');
        refreshIcons();
      }
    }

    // Fetch jobs table data & update live Dry Port Corridor summary
    await loadJobsTable();
    renderDashboardCorridors(currentJobs);
  } catch (err) {
    console.error('Error loading dashboard data:', err);
  }
}

function renderDashboardCorridors(jobs = []) {
  const tbody = document.getElementById('dashboardCorridorTableBody');
  if (!tbody) return;
  const corridors = [
    { code: 'MOJ', name: 'Mojo Dry Port (MOJ)', sub: 'Main Ethiopian Freight Hub', dot: 'bg-emerald-500', cls: 'Primary Corridor', clsStyle: 'bg-sky-50 text-sky-800 border-sky-100', route: 'Djibouti ➔ Dewele (DDL02) ➔ Mojo', unit: 'Containers' },
    { code: 'KAL', name: 'Kality Dry Port (KAL)', sub: 'Addis Ababa Metropolitan Terminal', dot: 'bg-sky-500', cls: 'Addis Direct', clsStyle: 'bg-indigo-50 text-indigo-800 border-indigo-100', route: 'Addis Direct Delivery Check', unit: 'Containers' },
    { code: 'DDL', name: 'Dewele / Djibouti (DDL)', sub: 'Cross-Border Gateway Terminal', dot: 'bg-amber-500', cls: 'Cross-Border', clsStyle: 'bg-amber-50 text-amber-800 border-amber-100', route: 'Doraleh Container Terminal (DCT)', unit: 'Shipments' }
  ];
  const activeJobs = (Array.isArray(jobs) ? jobs : []).filter(j => j.status !== 'Cleared');
  tbody.innerHTML = corridors.map(c => {
    const matched = activeJobs.filter(j => String(j.operationPort || '').toUpperCase() === c.code);
    const ctrCount = matched.reduce((sum, j) => sum + (Array.isArray(j.containers) && j.containers.length > 0 ? j.containers.length : 1), 0);
    const names = [...new Set(matched.map(j => j.consignee?.name || j.customerName).filter(Boolean))];
    const namesText = names.length > 0 ? escapeHtml(names.slice(0, 3).join(', ')) + (names.length > 3 ? ` +${names.length - 3}` : '') : '<span class="text-slate-400 font-normal">No active files</span>';
    return `
      <tr class="hover:bg-slate-50/80 transition cursor-pointer" onclick="filterByPortAndSwitch('${c.code}')">
        <td>
          <div class="flex items-center gap-2.5">
            <span class="w-2.5 h-2.5 rounded-full ${c.dot} flex-shrink-0"></span>
            <div>
              <strong class="text-slate-900 font-bold block">${c.name}</strong>
              <span class="text-[10px] text-slate-400">${c.sub}</span>
            </div>
          </div>
        </td>
        <td><span class="${c.clsStyle} font-bold text-[11px] px-2.5 py-0.5 rounded border">${c.cls}</span></td>
        <td><span class="font-extrabold text-slate-900 text-sm">${ctrCount}</span> <span class="text-slate-500 font-medium text-[11px]">${c.unit}</span></td>
        <td class="text-slate-600 font-medium">${c.route}</td>
        <td><span class="font-semibold text-sky-700">${namesText}</span></td>
        <td class="text-right">
          <button class="bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold px-3 py-1 rounded text-xs inline-flex items-center gap-1 transition">
            <span>Filter ${c.code}</span>
            <i data-lucide="arrow-right" class="w-3 h-3"></i>
          </button>
        </td>
      </tr>`;
  }).join('');
  refreshIcons();
}

// -----------------------------------------------------------------------------
// 2. JOBS TABLE LOADER & RENDERER
// -----------------------------------------------------------------------------
async function loadJobsTable(query = '') {
  try {
    const res = await fetch(`/api/jobs${query}`);
    if (res.ok) {
      currentJobs = await res.json();
      renderJobsTable(currentJobs);
      renderDashboardRecentJobs(currentJobs.slice(0, 5));
    }
  } catch (err) {
    console.error('Error fetching jobs:', err);
  }
}

function renderDashboardRecentJobs(jobs) {
  const tbody = document.getElementById('dashboardRecentJobsBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  jobs.forEach(job => {
    const tr = document.createElement('tr');
    tr.className = 'border-b border-slate-100 hover:bg-slate-50/80 transition-colors';

    let statusBadge = '<span class="badge-pill badge-held">IN TRANSIT</span>';
    if (job.status === 'Cleared') {
      statusBadge = '<span class="badge-pill badge-cleared">CLEARED</span>';
    } else if (job.status === 'Customs Check') {
      statusBadge = '<span class="badge-pill badge-credit">CUSTOMS CHECK</span>';
    } else if (job.status === 'Doc Missing') {
      statusBadge = '<span class="badge-pill badge-due">DOC MISSING</span>';
    } else if (job.status === 'At Djibouti') {
      statusBadge = '<span class="badge-pill badge-held">AT DJIBOUTI</span>';
    }

    tr.innerHTML = `
      <td>
        <span class="font-extrabold text-sky-800 text-xs tracking-tight cursor-pointer hover:underline" onclick="loadJobCockpit('${job.id}')">${job.fileRefNumber}</span>
      </td>
      <td>
        <div class="font-bold text-slate-900 text-xs">${job.consignee?.name || 'N/A'}</div>
        <div class="text-[10px] text-slate-500">${job.blNumber || ''}</div>
      </td>
      <td>
        <span class="font-bold text-xs bg-slate-100 px-2 py-0.5 rounded text-slate-700">${job.operationPort}</span>
      </td>
      <td>
        <span class="font-mono text-xs text-slate-800">${job.containerNumber || 'N/A'}</span>
      </td>
      <td>${statusBadge}</td>
      <td class="text-center">
        <button onclick="loadJobCockpit('${job.id}')" class="bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 mx-auto transition">
          <i data-lucide="eye" class="w-3 h-3"></i>
          <span>Cockpit</span>
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  refreshIcons();
}

function setJobsPage(pageNum) {
  jobsCurrentPage = pageNum;
  renderJobsTable(currentJobs);
}

function changeJobsPageSize(newSize) {
  jobsPageSize = newSize;
  jobsCurrentPage = 1;
  renderJobsTable(currentJobs);
}

function renderJobsTable(jobs) {
  const tbody = document.getElementById('jobsTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  let filtered = jobs;
  if (currentTabFilter === 'active') {
    filtered = jobs.filter(j => j.status !== 'Cleared');
  } else if (currentTabFilter === 'cleared' || currentTabFilter === 'finalised') {
    filtered = jobs.filter(j => j.status === 'Cleared' || j.finalisedYear);
  }

  // Quick search filter
  const searchVal = (document.getElementById('tableQuickSearch')?.value || '').toLowerCase().trim();
  if (searchVal) {
    filtered = filtered.filter(j =>
      (j.fileRefNumber || '').toLowerCase().includes(searchVal) ||
      (j.declaration?.decNumber || '').toLowerCase().includes(searchVal) ||
      (j.declaration?.regNumber || '').toLowerCase().includes(searchVal) ||
      (j.containerOpeningNo || '').toLowerCase().includes(searchVal) ||
      (j.consignee?.name || '').toLowerCase().includes(searchVal) ||
      (j.customerName || '').toLowerCase().includes(searchVal) ||
      (j.blNumber || '').toLowerCase().includes(searchVal) ||
      (j.permitNo || '').toLowerCase().includes(searchVal) ||
      (j.djAgent || '').toLowerCase().includes(searchVal) ||
      (j.containerNumber || '').toLowerCase().includes(searchVal) ||
      (j.containers || []).some(c => (c.containerNumber || '').toLowerCase().includes(searchVal)) ||
      (j.operationPort || '').toLowerCase().includes(searchVal)
    );
  }

  filteredJobsList = filtered;
  const total = filtered.length;
  const pageSize = jobsPageSize === 'ALL' ? total || 1 : Number(jobsPageSize);
  const totalPages = Math.ceil(total / pageSize) || 1;
  if (jobsCurrentPage > totalPages) jobsCurrentPage = totalPages;
  if (jobsCurrentPage < 1) jobsCurrentPage = 1;

  const startIndex = (jobsCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, total);
  const pageItems = filtered.slice(startIndex, endIndex);

  const countEl = document.getElementById('tableEntriesCount');
  if (countEl) {
    countEl.textContent = total > 0
      ? `Showing ${startIndex + 1} to ${endIndex} of ${total} entries`
      : 'Showing 0 of 0 entries';
  }

  renderPaginationControls('jobsPaginationControls', jobsCurrentPage, totalPages, 'setJobsPage');

  if (pageItems.length === 0) {
    tbody.innerHTML = `<tr><td colspan="12" class="text-center py-8 text-slate-400 italic">No job files found matching your search.</td></tr>`;
    refreshIcons();
    return;
  }

  pageItems.forEach((job, index) => {
    const tr = document.createElement('tr');
    tr.className = 'border-b border-slate-100 hover:bg-slate-50/80 transition-colors';

    // Status Badge
    let statusBadge = '<span class="badge-pill badge-held">IN TRANSIT</span>';
    if (job.status === 'Cleared') {
      statusBadge = '<span class="badge-pill badge-cleared">CLEARED</span>';
    } else if (job.status === 'Customs Check') {
      statusBadge = '<span class="badge-pill badge-credit">CUSTOMS CHECK</span>';
    } else if (job.status === 'Doc Missing') {
      statusBadge = '<span class="badge-pill badge-due">DOC MISSING</span>';
    }

    // CPO Badge
    let cpoBadge = '<span class="badge-pill badge-held">HELD (BOA)</span>';
    if (job.cpoStatus === 'RETURNED') {
      cpoBadge = '<span class="badge-pill badge-paid">RETURNED</span>';
    }

    // Net Balance formatting
    const netBal = Number(job.netBalance || 0);
    const balanceColor = netBal < 0 ? 'text-rose-600 font-bold' : netBal > 0 ? 'text-emerald-600 font-bold' : 'text-slate-500';
    const balanceText = `${netBal < 0 ? '' : '+'}${netBal.toLocaleString()} ETB`;

    const decNo = job.declaration?.decNumber || 'Pending Dec';
    const decBadgeClass = decNo && decNo !== 'Pending Dec' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200';
    const divLabel = job.division || (job.fileRefNumber?.toUpperCase().startsWith('HALAL') ? 'HALAL' : 'ABM');
    const divBadge = divLabel === 'HALAL'
      ? `<span class="ml-1 text-[9px] font-black bg-purple-100 text-purple-800 px-1.5 py-0.5 rounded">HALAL</span>`
      : `<span class="ml-1 text-[9px] font-bold bg-sky-100 text-sky-800 px-1.5 py-0.5 rounded">ABM</span>`;

    const mode = job.modeOfOperation || 'Unimodal';
    const modeBadgeClass = mode === 'Multimodal' ? 'bg-amber-100 text-amber-800' : mode === 'Intermodal' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-700';

    // Initial Deposit info
    const depositsList = job.deposits || [];
    const firstDep = depositsList.length > 0 ? depositsList[0] : null;
    const depAmt = Number(job.initialDepositAmount || firstDep?.amount || 0);
    const depType = job.initialDepositType || firstDep?.type || 'Cash';
    const depDate = job.initialDepositDate || firstDep?.date || '';
    const depAttachment = firstDep?.attachment || job.initialDepositAttachment || null;

    let depositDisplay = '<span class="text-slate-400 text-[11px]">— No Deposit —</span>';
    if (depAmt > 0) {
      depositDisplay = `
        <div class="font-bold text-slate-900 text-xs">${depAmt.toLocaleString()} ETB</div>
        <div class="text-[10px] text-slate-500">${escapeHtml(depType)} ${depDate ? '• ' + depDate : ''}</div>
        ${depAttachment ? `<button onclick="viewReceiptImage('${escapeHtml(job.fileRefNumber)}', '${escapeHtml(depAttachment.url || depAttachment)}', event)" class="mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded border border-sky-200 hover:bg-sky-100">📷 Receipt</button>` : ''}
      `;
    }

    tr.innerHTML = `
      <td class="text-center font-bold text-slate-400 text-xs">${startIndex + index + 1}</td>
      <td>
        <div class="font-extrabold text-sky-800 text-xs tracking-tight flex items-center">${escapeHtml(job.fileRefNumber)}${divBadge}</div>
        <div class="text-[10px] text-slate-400 mt-0.5">Opened: ${job.openingDate || 'N/A'}</div>
      </td>
      <td>
        <div class="font-bold text-slate-900 text-xs">${escapeHtml(job.consignee?.name || job.consigneeName || 'N/A')}</div>
        <div class="text-[11px] text-sky-700 font-semibold">${escapeHtml(job.clientName || job.customerName || '')}</div>
      </td>
      <td>
        <div class="text-xs font-semibold text-slate-700 max-w-[140px] truncate" title="${escapeHtml(job.assignedStaff || '')}">${escapeHtml(job.assignedStaff || '—')}</div>
      </td>
      <td>
        <span class="inline-block text-[10px] font-bold px-2 py-0.5 rounded ${modeBadgeClass}">${escapeHtml(mode)}</span>
        <div class="text-[10px] font-mono text-slate-500 mt-0.5">${escapeHtml(job.mark || 'CY/TO CY')}</div>
      </td>
      <td>
        <div class="font-mono text-xs text-slate-800">${escapeHtml(job.consignee?.tin || job.consigneeTin || '—')}</div>
        <div class="text-[10px] text-slate-500">${escapeHtml(job.consignee?.phone || job.consigneePhone || '')}</div>
      </td>
      <td>
        <div class="font-bold text-xs text-slate-800">${escapeHtml(job.operationPort || 'MOJ')}</div>
        <div class="text-[10px] text-slate-500">${escapeHtml(job.djAgent || '—')}</div>
      </td>
      <td>
        <div class="font-mono text-xs text-slate-800 font-bold">${escapeHtml(decNo)}</div>
        <div class="text-[10px] font-mono text-slate-500">BL: ${escapeHtml(job.blNumber || 'PENDING')}</div>
      </td>
      <td>${depositDisplay}</td>
      <td>${statusBadge}</td>
      <td class="text-right ${balanceColor} text-xs tabular-nums">${balanceText}</td>
      <td class="text-center">
        <div class="flex items-center justify-center gap-1">
          <button onclick="openJobProfileView('${job.id}')" class="btn-card-action bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100" title="Full Folder Summary Profile">
            <i data-lucide="info" class="w-3.5 h-3.5"></i>
            <span>Full Profile</span>
          </button>
          <button onclick="loadJobCockpit('${job.id}')" class="btn-card-action" title="Open Master Cockpit">
            <i data-lucide="eye" class="w-3.5 h-3.5"></i>
            <span>Cockpit</span>
          </button>
          <button onclick="deleteJob('${job.id}')" class="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition" title="Delete File">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  refreshIcons();
}

// -----------------------------------------------------------------------------
// 3. MASTER JOB COCKPIT (ABM00240/26 - Bilal Sadik Focus)
// -----------------------------------------------------------------------------
let cachedCockpitJobs = [];
let selectedCockpitLabel = '';

async function ensureCockpitJobsLoaded(forceRefresh = false) {
  if (!forceRefresh && cachedCockpitJobs.length > 0) return cachedCockpitJobs;
  try {
    if (!forceRefresh && Array.isArray(currentJobs) && currentJobs.length > 0) {
      cachedCockpitJobs = currentJobs;
      return cachedCockpitJobs;
    }
    const res = await fetch('/api/jobs');
    if (res.ok) {
      cachedCockpitJobs = await res.json();
      if (!Array.isArray(currentJobs) || !currentJobs.length) currentJobs = cachedCockpitJobs;
    }
  } catch (err) {
    console.error('Error loading cockpit jobs list:', err);
  }
  return cachedCockpitJobs;
}

async function ensureCockpitLoaded() {
  const jobs = await ensureCockpitJobsLoaded(false);
  if (!activeCockpitJob && jobs.length > 0) {
    await loadJobCockpit(jobs[0].id);
  } else if (activeCockpitJob) {
    populateCockpitJobSwitcher(activeCockpitJob.id);
    const inp = document.getElementById('cockpitRefSearchInput');
    if (inp && !inp.value) {
      selectedCockpitLabel = `${activeCockpitJob.fileRefNumber} — ${activeCockpitJob.consignee?.name || activeCockpitJob.customerName || 'N/A'}`;
      inp.value = selectedCockpitLabel;
    }
  }
}

async function openCockpitRefDropdown(forceShowAll = true) {
  const dd = document.getElementById('cockpitRefDropdown');
  const inp = document.getElementById('cockpitRefSearchInput');
  if (!dd) return;
  await ensureCockpitJobsLoaded(false);
  if (forceShowAll && inp && inp.value === selectedCockpitLabel) {
    inp.select();
  }
  filterCockpitRefDropdown(forceShowAll);
  dd.classList.remove('hidden');
}

function toggleCockpitRefDropdown() {
  const dd = document.getElementById('cockpitRefDropdown');
  if (!dd) return;
  if (dd.classList.contains('hidden')) {
    openCockpitRefDropdown(true);
    document.getElementById('cockpitRefSearchInput')?.focus();
  } else {
    dd.classList.add('hidden');
  }
}

function filterCockpitRefDropdown(forceShowAll = false) {
  const dd = document.getElementById('cockpitRefDropdown');
  const inp = document.getElementById('cockpitRefSearchInput');
  if (!dd) return;
  const raw = (inp?.value || '').trim();
  const q = (forceShowAll || raw === selectedCockpitLabel) ? '' : raw.toLowerCase();
  const activeId = document.getElementById('cockpitJobSwitcher')?.value || activeCockpitJob?.id || '';

  const list = (cachedCockpitJobs || []).filter(j => {
    if (!q) return true;
    return (j.fileRefNumber || '').toLowerCase().includes(q)
      || (j.consignee?.name || j.customerName || '').toLowerCase().includes(q)
      || (j.consignee?.tin || '').toLowerCase().includes(q)
      || (j.blNumber || '').toLowerCase().includes(q)
      || (j.containerNumber || '').toLowerCase().includes(q);
  });

  if (list.length === 0) {
    dd.innerHTML = `<div class="px-3 py-3 text-xs text-slate-400 italic">No matching File Ref No.</div>`;
  } else {
    dd.innerHTML = list.slice(0, 50).map(j => `
      <button type="button" onclick="selectCockpitJobRef('${j.id}')" class="w-full text-left px-3 py-2 hover:bg-sky-50 flex items-center justify-between gap-2 cursor-pointer ${j.id === activeId ? 'bg-sky-50 border-l-4 border-[#0284c7]' : ''}">
        <div class="min-w-0">
          <div class="font-bold text-xs text-[#0284c7] truncate">${escapeHtml(j.fileRefNumber || '')} <span class="text-slate-800">— ${escapeHtml(j.consignee?.name || j.customerName || 'N/A')}</span></div>
          <div class="text-[10px] text-slate-400 truncate">TIN: ${escapeHtml(j.consignee?.tin || '—')} · B/L: ${escapeHtml(j.blNumber || 'PENDING')} · Ctr: ${escapeHtml(j.containerNumber || '—')}</div>
        </div>
        <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9px] font-bold shrink-0">${escapeHtml(j.operationPort || 'MOJ')}</span>
      </button>
    `).join('');
  }
  if (!forceShowAll) dd.classList.remove('hidden');
}

async function selectCockpitJobRef(jobId) {
  const dd = document.getElementById('cockpitRefDropdown');
  if (dd) dd.classList.add('hidden');
  if (!jobId) return;
  await loadJobCockpit(jobId);
}

document.addEventListener('click', (e) => {
  const wrap = document.getElementById('cockpitRefComboboxWrap');
  const dd = document.getElementById('cockpitRefDropdown');
  if (wrap && dd && !wrap.contains(e.target)) dd.classList.add('hidden');
});

async function populateCockpitJobSwitcher(selectedId) {
  const hidden = document.getElementById('cockpitJobSwitcher');
  const inp = document.getElementById('cockpitRefSearchInput');
  const jobs = await ensureCockpitJobsLoaded(false);
  if (hidden) hidden.value = selectedId || '';
  if (selectedId && inp) {
    const found = jobs.find(j => j.id === selectedId) || (activeCockpitJob && activeCockpitJob.id === selectedId ? activeCockpitJob : null);
    if (found) {
      selectedCockpitLabel = `${found.fileRefNumber} — ${found.consignee?.name || found.customerName || 'N/A'}`;
      inp.value = selectedCockpitLabel;
    }
  }
}

async function renderCockpitLinkedSummaryBar(job) {
  const bar = document.getElementById('cockpitLinkedSummaryBar');
  if (!bar || !job) return;

  const dj = job.djCosts || {};
  const agent = dj.agentType || job.djAgent || 'Alpha';
  const djUsd = Number(dj.totalUsd || 0);
  const djEtb = Number(dj.totalEtb || 0);
  const demRes = (typeof window.calculateDemurrage === 'function' && (job.arrivalDate || job.actualReturnDate))
    ? window.calculateDemurrage({
        shippingLine: job.shippingLine || 'MAERSK',
        containerType: job.containerType || "1*20' GP",
        containerCount: Math.max(1, Number(job.containersCount) || (Array.isArray(job.containers) ? job.containers.length : 1)),
        arrivalDate: job.arrivalDate || '',
        freeDays: job.freeDaysRemaining ?? 10,
        actualReturnDate: job.actualReturnDate || '',
        depositUsd: Number(job.demurrageDepositUsd) || 0,
        tier1Rate: job.demurrageTier1Rate ?? dj.demurrageTier1Rate ?? '',
        tier2Rate: job.demurrageTier2Rate ?? dj.demurrageTier2Rate ?? ''
      })
    : null;
  const demBadge = demRes
    ? (demRes.actualOverdueDays > 0
        ? `<span class="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">Overdue ${demRes.actualOverdueDays}d · $${demRes.actualCostUsd.toFixed(2)}</span>`
        : `<span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">Free Time Safe</span>`)
    : `<span class="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">No Arrival Date</span>`;

  let linkedTrucks = [];
  try {
    const tRes = await fetch(`/api/transport?search=${encodeURIComponent(job.fileRefNumber || '')}`);
    if (tRes.ok) {
      const tData = await tRes.json();
      const targetRef = (job.fileRefNumber || '').trim().toLowerCase();
      linkedTrucks = (tData.dispatches || []).filter(d => (d.fileRef || '').trim().toLowerCase() === targetRef);
    }
  } catch (err) {
    console.warn('Could not load linked transport for cockpit:', err);
  }

  const totalTruckFreight = linkedTrucks.reduce((s, d) => s + Number(d.totalFreightEtb || 0), 0);
  const unpaidTrucks = linkedTrucks.filter(d => (d.paymentStatus || 'UNPAID').toUpperCase() !== 'PAID');
  const redTrucks = unpaidTrucks.filter(d => d.alertLevel === 'RED').length;
  const yellowTrucks = unpaidTrucks.filter(d => d.alertLevel === 'YELLOW').length;

  let truckStatusBadge = `<span class="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">No Dispatches</span>`;
  if (linkedTrucks.length > 0) {
    if (unpaidTrucks.length === 0) {
      truckStatusBadge = `<span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">All Paid</span>`;
    } else if (redTrucks > 0) {
      truckStatusBadge = `<span class="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">${redTrucks} Overdue / Due</span>`;
    } else if (yellowTrucks > 0) {
      truckStatusBadge = `<span class="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">${yellowTrucks} Due Soon</span>`;
    } else {
      truckStatusBadge = `<span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">${unpaidTrucks.length} Unpaid (On Track)</span>`;
    }
  }

  bar.innerHTML = `
    <div class="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex items-center justify-between gap-3">
      <div class="min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Djibouti Cost Sheet (Live)</span>
          <span class="px-2 py-0.5 rounded bg-sky-50 text-[#0284c7] text-[10px] font-bold">${escapeHtml(agent)}</span>
          ${demBadge}
        </div>
        <div class="text-sm font-extrabold text-slate-900 mt-1 tabular-nums">
          $${djUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          <span class="text-xs font-semibold text-slate-500 ml-1">(${djEtb.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB)</span>
        </div>
      </div>
      <button type="button" onclick="switchView('dj')" class="shrink-0 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer">Open DJ Sheet</button>
    </div>

    <div class="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex items-center justify-between gap-3">
      <div class="min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Inland Transport &amp; Credit (Live)</span>
          ${truckStatusBadge}
        </div>
        <div class="text-sm font-extrabold text-slate-900 mt-1 tabular-nums">
          ${linkedTrucks.length} Transport${linkedTrucks.length === 1 ? '' : 's'}
          <span class="text-xs font-semibold text-slate-500 ml-1">· ${totalTruckFreight.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</span>
        </div>
      </div>
      <button type="button" onclick="switchView('transport'); setTimeout(()=>{ const s=document.getElementById('trSearchInput'); if(s){ s.value='${escapeHtml(job.fileRefNumber || '')}'; loadTransportDispatches(); } }, 50);" class="shrink-0 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer">View Fleet</button>
    </div>
  `;
}

async function loadJobCockpit(jobId) {
  try {
    if (!jobId) {
      const jobs = await ensureCockpitJobsLoaded(false);
      if (!jobs.length) return;
      jobId = jobs[0].id;
    }

    const res = await fetch(`/api/jobs/${jobId}`);
    if (!res.ok) throw new Error('Failed to fetch job detail');

    const job = await res.json();
    activeCockpitJob = job;
    selectedFinDeskJobId = job.id;

    // Switch view
    switchView('cockpit');
    populateCockpitJobSwitcher(job.id);

    // Update sidebar cockpit label
    const cockpitLabel = document.getElementById('sidebarCockpitText');
    if (cockpitLabel && job) {
      cockpitLabel.textContent = `Cockpit (${job.fileRefNumber})`;
    }

    const depositsList = job.deposits || [];
    const expensesList = job.expenses || [];

    // Populate Blue Jacket header (Real data only — no fake defaults)
    document.getElementById('cockpitFileRefBadge').textContent = job.fileRefNumber || '—';
    document.getElementById('cockpitRefNumber').textContent = job.fileRefNumber || '—';
    document.getElementById('cockpitStatusBadge').textContent = (job.status || 'In Transit').toUpperCase();
    document.getElementById('cockpitConsigneeName').textContent = job.consignee?.name || job.customerName || '—';
    document.getElementById('cockpitTin').textContent = job.consignee?.tin || '—';
    document.getElementById('cockpitPhone').textContent = job.consignee?.phone || '—';
    document.getElementById('cockpitStaff').textContent = job.assignedStaff || '—';
    document.getElementById('cockpitPort').textContent = job.operationPort || 'MOJ';
    document.getElementById('cockpitBlNumber').textContent = job.blNumber || '—';
    document.getElementById('cockpitContainer').textContent = job.containerNumber ? `${job.containerNumber} (${job.containerType || '20GP'})` : '—';

    // Real Customs Tax (with fallback to Customs Duty expenses)
    let taxPaid = Number(job.declaration?.taxBreakdown?.totalTaxPaid || job.declaration?.customsTaxTotal || 0);
    if (!taxPaid) {
      taxPaid = expensesList
        .filter(e => (e.category || '').toLowerCase().includes('customs'))
        .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    }
    document.getElementById('cockpitCustomsTax').textContent = `${taxPaid.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
    document.getElementById('cockpitDecNo').textContent = job.declaration?.decNumber || 'Pending';

    // Dynamic Demurrage Free Days / Return Date via calculateDemurrage
    const freeDaysEl = document.getElementById('cockpitFreeDaysText');
    if (freeDaysEl) {
      const demLive = (typeof window.calculateDemurrage === 'function' && (job.arrivalDate || job.actualReturnDate))
        ? window.calculateDemurrage({
            shippingLine: job.shippingLine || 'MAERSK',
            containerType: job.containerType || "1*20' GP",
            containerCount: Math.max(1, Number(job.containersCount) || (Array.isArray(job.containers) ? job.containers.length : 1)),
            arrivalDate: job.arrivalDate || '',
            freeDays: job.freeDaysRemaining ?? 10,
            actualReturnDate: job.actualReturnDate || '',
            depositUsd: Number(job.demurrageDepositUsd) || 0,
            tier1Rate: job.demurrageTier1Rate ?? job.djCosts?.demurrageTier1Rate ?? '',
            tier2Rate: job.demurrageTier2Rate ?? job.djCosts?.demurrageTier2Rate ?? ''
          })
        : null;
      if (demLive && demLive.freeExpiryDate) {
        if (job.actualReturnDate) {
          freeDaysEl.textContent = demLive.actualOverdueDays > 0
            ? `Returned (${demLive.actualOverdueDays}d Overdue)`
            : `Returned (On Time)`;
        } else {
          const diff = Math.ceil((new Date(demLive.freeExpiryDate) - new Date().setHours(0, 0, 0, 0)) / 86400000);
          freeDaysEl.textContent = diff < 0
            ? `Overdue (${Math.abs(diff)}d) · Exp: ${demLive.freeExpiryDate}`
            : `${diff} Days Left (Exp: ${demLive.freeExpiryDate})`;
        }
      } else if (job.tillDate || job.returnDate) {
        const dt = job.actualReturnDate || job.returnDate || job.tillDate;
        const diff = Math.ceil((new Date(dt) - new Date().setHours(0, 0, 0, 0)) / 86400000);
        freeDaysEl.textContent = diff < 0 ? `Overdue (${Math.abs(diff)}d) · Return: ${dt}` : `${diff} Days Left (Return: ${dt})`;
      } else if (job.freeDaysRemaining !== undefined && job.freeDaysRemaining !== null) {
        freeDaysEl.textContent = `${job.freeDaysRemaining} Days`;
      } else {
        freeDaysEl.textContent = '—';
      }
    }

    // Dynamic Empty Box Guarantee status
    const emptyBoxEl = document.getElementById('cockpitEmptyBoxStatus');
    if (emptyBoxEl) {
      const cpos = depositsList.filter(d => d.category === 'GUARANTEE_CPO');
      if (cpos.some(d => d.status === 'RETURNED')) {
        emptyBoxEl.textContent = 'CPO Returned';
      } else if (cpos.length > 0 || job.declaration?.emptyGuaranteeApproved) {
        emptyBoxEl.textContent = 'Approved / Held';
      } else {
        emptyBoxEl.textContent = 'Pending';
      }
    }

    // Live Linked Operations Strip (DJ Cost Sheet + Inland Transport)
    renderCockpitLinkedSummaryBar(job);

    // Calculate live financial summary from all deposits & itemized expenses (100% summed!)
    const opCash = depositsList.reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const expSum = expensesList.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const svc = Number(job.billing?.serviceChargeEtb || 0) + Number(job.billing?.officeChargeEtb || 0);
    const totalExp = expSum + svc;
    const netBal = opCash - totalExp;

    document.getElementById('sumOperatingDeposit').textContent = `${opCash.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
    document.getElementById('sumTotalExpenses').textContent = `${totalExp.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
    document.getElementById('sumNetBalance').textContent = `${netBal > 0 ? '+' : ''}${netBal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;

    const balStatusEl = document.getElementById('cockpitBalanceStatus');
    const balCardEl = document.getElementById('cockpitNetBalanceCard');
    const balHintEl = document.getElementById('cockpitBalanceHint');
    if (netBal < 0) {
      if (balStatusEl) { balStatusEl.textContent = 'CLIENT OWES NOHADA'; balStatusEl.className = 'badge-pill badge-due text-[10px]'; }
      if (balCardEl) balCardEl.className = 'bg-white border-2 border-red-300 rounded-xl p-4 shadow-xs bg-red-50/40';
      if (balHintEl) balHintEl.textContent = `Client must settle ${Math.abs(netBal).toLocaleString()} ETB to close file`;
    } else if (netBal > 0) {
      if (balStatusEl) { balStatusEl.textContent = 'REFUNDABLE TO CLIENT'; balStatusEl.className = 'badge-pill badge-credit text-[10px]'; }
      if (balCardEl) balCardEl.className = 'bg-white border-2 border-sky-300 rounded-xl p-4 shadow-xs bg-sky-50/40';
      if (balHintEl) balHintEl.textContent = `Client has ${netBal.toLocaleString()} ETB credit balance`;
    } else {
      if (balStatusEl) { balStatusEl.textContent = 'SETTLED'; balStatusEl.className = 'badge-pill badge-paid text-[10px]'; }
      if (balCardEl) balCardEl.className = 'bg-white border border-slate-200 rounded-xl p-4 shadow-xs';
      if (balHintEl) balHintEl.textContent = 'All balances reconciled';
    }

    // Populate free days and return date badges
    const cockpitRetDate = job.actualReturnDate || job.predictedReturnDate || job.returnDate || job.tillDate;
    const freeDaysDisplayEl = document.getElementById('cockpitFreeDaysDisplay');
    const tillDateBadge = document.getElementById('cockpitTillDateBadge');
    const containerRefEl = document.getElementById('cockpitContainerRefDisplay');
    const carrierLineEl = document.getElementById('cockpitCarrierLineDisplay');

    if (freeDaysDisplayEl) freeDaysDisplayEl.textContent = job.freeDaysRemaining ?? '10';
    if (tillDateBadge) tillDateBadge.textContent = cockpitRetDate ? `Return Date: ${cockpitRetDate}` : `Free Days: ${job.freeDaysRemaining ?? 10} Days`;
    if (containerRefEl) containerRefEl.textContent = job.containerNumber || 'PENDING';
    if (carrierLineEl) carrierLineEl.textContent = job.shippingLine || 'Maersk Line';

    // Populate interactive Return Date & Demurrage Settlement calculator in Tab 4
    const cpLineSel = document.getElementById('cpDemLine');
    if (cpLineSel) {
      const upLine = String(job.shippingLine || '').toUpperCase();
      cpLineSel.value = upLine.includes('CMA') ? 'CMA CGM' : upLine.includes('PIL') ? 'PIL' : upLine.includes('AFRICA') ? 'AFRICA SHIPPING AGENCY' : 'MAERSK';
    }
    const cpCtrTypeEl = document.getElementById('cpDemCtrType');
    if (cpCtrTypeEl) cpCtrTypeEl.value = job.containerType || "1*20' GP";
    if (document.getElementById('cpDemCtrCount')) {
      document.getElementById('cpDemCtrCount').value = Math.max(1, Number(job.containersCount) || (Array.isArray(job.containers) ? job.containers.length : 1));
    }
    if (document.getElementById('cpDemArrivalDate')) document.getElementById('cpDemArrivalDate').value = job.arrivalDate || '';
    if (document.getElementById('cpDemFreeDays')) document.getElementById('cpDemFreeDays').value = job.freeDaysRemaining ?? 10;
    if (document.getElementById('cpDemActualReturn')) document.getElementById('cpDemActualReturn').value = job.actualReturnDate || '';
    if (document.getElementById('cpDemDepositUsd')) document.getElementById('cpDemDepositUsd').value = job.demurrageDepositUsd || '';
    if (document.getElementById('cpDemTier1Rate')) document.getElementById('cpDemTier1Rate').value = job.demurrageTier1Rate ?? job.djCosts?.demurrageTier1Rate ?? '';
    if (document.getElementById('cpDemTier2Rate')) document.getElementById('cpDemTier2Rate').value = job.demurrageTier2Rate ?? job.djCosts?.demurrageTier2Rate ?? '';
    recalcCockpitDemurrage();

    // Populate Deposits & CPO Guarantees sub-table
    renderCockpitDeposits(depositsList);

    // Populate Itemized Expenses sub-table
    renderCockpitExpenses(expensesList);

    // Populate 10-Point Document Checklist
    renderCockpitDocuments(job.documents || []);

    // Populate Dynamic Interactive 7-Stage Stepper
    renderCockpitStepper(job);

    // Populate Dynamic Customs Assessment & Tax Breakdown
    renderCockpitTaxAssessment(job);

    refreshIcons();
  } catch (err) {
    console.error('Error loading cockpit:', err);
  }
}

function renderCockpitLinkedModules(job) {
  const container = document.getElementById('cockpitLinkedModules');
  if (container) container.innerHTML = '';
}

let lastCockpitDemurrageSummary = null;

function recalcCockpitDemurrage() {
  const box = document.getElementById('cpDemSummaryBox');
  const expEl = document.getElementById('cpDemFreeExpiry');
  if (!box || typeof window.calculateDemurrage !== 'function') return;

  const line = document.getElementById('cpDemLine')?.value || 'MAERSK';
  const ctrType = document.getElementById('cpDemCtrType')?.value || "1*20' GP";
  const ctrCount = Number(document.getElementById('cpDemCtrCount')?.value) || 1;
  const arrivalDate = document.getElementById('cpDemArrivalDate')?.value || '';
  const freeDays = document.getElementById('cpDemFreeDays')?.value ?? 10;
  const actualReturnDate = document.getElementById('cpDemActualReturn')?.value || '';
  const depositUsd = Number(document.getElementById('cpDemDepositUsd')?.value) || 0;
  const tier1Rate = document.getElementById('cpDemTier1Rate')?.value ?? '';
  const tier2Rate = document.getElementById('cpDemTier2Rate')?.value ?? '';

  if (!arrivalDate) {
    lastCockpitDemurrageSummary = null;
    if (expEl) expEl.value = '';
    box.innerHTML = `<span class="text-slate-500">Enter Arrival Date and Free Days to auto-calculate Free Expiry Date, overdue days &amp; settlement.</span>`;
    return;
  }

  const r = window.calculateDemurrage({
    shippingLine: line,
    containerType: ctrType,
    containerCount: ctrCount,
    arrivalDate,
    freeDays,
    actualReturnDate,
    depositUsd,
    tier1Rate: tier1Rate !== '' ? tier1Rate : null,
    tier2Rate: tier2Rate !== '' ? tier2Rate : null
  });
  lastCockpitDemurrageSummary = r;

  if (expEl) expEl.value = r.freeExpiryDate || '';
  const freeDaysDisplayEl = document.getElementById('cockpitFreeDaysDisplay');
  const tillDateBadge = document.getElementById('cockpitTillDateBadge');
  if (freeDaysDisplayEl) freeDaysDisplayEl.textContent = r.freeDays;
  if (tillDateBadge) {
    tillDateBadge.textContent = actualReturnDate
      ? `Return Date: ${actualReturnDate}`
      : (r.freeExpiryDate ? `Free Expiry: ${r.freeExpiryDate}` : `Free Days: ${r.freeDays}`);
  }

  const badgeCls = r.status === 'REFUND_DUE'
    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
    : r.status === 'EXTRA_PAYABLE'
      ? 'bg-rose-100 text-rose-800 border-rose-300'
      : 'bg-slate-100 text-slate-700 border-slate-300';

  box.innerHTML = `
    <div class="flex flex-wrap items-center gap-4 text-slate-700">
      <span>Free Expiry: <strong class="text-slate-900">${escapeHtml(r.freeExpiryDate || '—')}</strong></span>
      <span>Overdue: <strong class="${r.actualOverdueDays > 0 ? 'text-rose-700' : 'text-emerald-700'}">${r.actualOverdueDays}d</strong></span>
      <span>Tiers: <strong>${r.tier1Days}d (T1) / ${r.tier2Days}d (T2+)</strong></span>
      <span>Actual Cost: <strong class="text-slate-900">$${r.actualCostUsd.toFixed(2)}</strong></span>
      ${r.depositUsd > 0 ? `<span>Deposit: <strong>$${r.depositUsd.toFixed(2)}</strong></span>` : ''}
    </div>
    <span class="px-2.5 py-0.5 rounded-full border font-bold ${badgeCls}">${escapeHtml(r.message)}</span>
  `;
}

async function saveCockpitReturnDemurrage() {
  if (!activeCockpitJob) return;
  recalcCockpitDemurrage();

  const shippingLine = document.getElementById('cpDemLine')?.value || 'MAERSK';
  const containerType = document.getElementById('cpDemCtrType')?.value || "1*20' GP";
  const containersCount = Math.max(1, Number(document.getElementById('cpDemCtrCount')?.value) || 1);
  const arrivalDate = document.getElementById('cpDemArrivalDate')?.value || '';
  const freeDaysRemaining = Number(document.getElementById('cpDemFreeDays')?.value ?? 10);
  const freeExpiryDate = document.getElementById('cpDemFreeExpiry')?.value || '';
  const actualReturnDate = document.getElementById('cpDemActualReturn')?.value || '';
  const demurrageDepositUsd = Number(document.getElementById('cpDemDepositUsd')?.value) || 0;
  const demurrageTier1Rate = document.getElementById('cpDemTier1Rate')?.value ?? '';
  const demurrageTier2Rate = document.getElementById('cpDemTier2Rate')?.value ?? '';
  const actualDemurrageUsd = lastCockpitDemurrageSummary ? Number(lastCockpitDemurrageSummary.actualCostUsd || 0) : 0;

  try {
    const res = await fetch(`/api/jobs/${activeCockpitJob.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shippingLine,
        containerType,
        containersCount,
        arrivalDate: arrivalDate || null,
        freeDaysRemaining,
        tillDate: freeExpiryDate || null,
        predictedReturnDate: freeExpiryDate || null,
        actualReturnDate: actualReturnDate || null,
        returnDate: actualReturnDate || freeExpiryDate || null,
        demurrageDepositUsd,
        demurrageTier1Rate,
        demurrageTier2Rate,
        demurrageSummary: lastCockpitDemurrageSummary,
        actualDemurrageUsd,
        syncDjDemurrage: true
      })
    });
    if (res.ok) {
      showToast('✅ Return Date & Demurrage synced to Djibouti Cost Sheet!', 'success');
      await loadJobCockpit(activeCockpitJob.id);
      switchCockpitTab('containers');
      await loadDjSheet();
      await loadDashboardData();
    } else {
      const err = await res.json().catch(() => ({}));
      alert(`Error: ${err.error || 'Failed to save return date & demurrage'}`);
    }
  } catch (err) {
    console.error('Error saving cockpit demurrage:', err);
    alert('Network error while saving return date & demurrage.');
  }
}

function renderCockpitContainers(job) {
  const tbody = document.getElementById('cockpitContainersTableBody');
  const tillBadge = document.getElementById('cockpitTillDateBadge');
  const retDate = job.actualReturnDate || job.predictedReturnDate || job.returnDate || job.tillDate;
  if (tillBadge) {
    tillBadge.textContent = retDate ? `Return Date: ${retDate}` : `Free Days: ${job.freeDaysRemaining || 10}`;
  }
  if (!tbody) return;
  tbody.innerHTML = '';

  const list = Array.isArray(job.containers) && job.containers.length > 0
    ? job.containers
    : (job.containerNumber ? [{
        id: `ctr-${job.id}-1`,
        containerNumber: job.containerNumber,
        containerType: job.containerType || "1*20' GP",
        sealNumber: job.sealNumber || '—',
        arrivalDate: job.arrivalDate || '—',
        freeDays: job.freeDaysRemaining || 14,
        emptyReturned: false
      }] : []);

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center py-6 text-slate-400 italic">No containers recorded for this file.</td></tr>`;
    return;
  }

  list.forEach((c, idx) => {
    const tr = document.createElement('tr');
    tr.className = 'border-b border-slate-100';
    const retBadge = c.emptyReturned
      ? `<span class="badge-pill badge-paid">RETURNED (${c.returnDate || 'Done'})</span>`
      : `<span class="badge-pill badge-held">IN TRANSIT / BOX OUT</span>`;

    tr.innerHTML = `
      <td class="font-bold text-slate-400">${idx + 1}</td>
      <td class="font-mono font-bold text-slate-900">${c.containerNumber}</td>
      <td>${c.containerType || '—'}</td>
      <td class="font-mono text-slate-600">${c.sealNumber || '—'}</td>
      <td>${c.arrivalDate || job.arrivalDate || '—'}</td>
      <td>${c.freeDays || job.freeDaysRemaining || 14} Days</td>
      <td>${retBadge}</td>
      <td class="text-center">
        ${c.emptyReturned
          ? `<span class="text-[11px] text-emerald-700 font-semibold">Interchange Done</span>`
          : `<button onclick="toggleContainerEmptyReturn('${c.id || c.containerNumber}')" class="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold px-2.5 py-1 rounded">Mark Returned</button>`
        }
      </td>
    `;
    tbody.appendChild(tr);
  });
}

async function addContainerToActiveJob() {
  if (!activeCockpitJob) return;
  const containerNumber = (document.getElementById('cockpitNewCtrNo')?.value || '').trim();
  const containerType = document.getElementById('cockpitNewCtrType')?.value || '20GP';
  const sealNumber = (document.getElementById('cockpitNewCtrSeal')?.value || '').trim();
  const freeDays = Number(document.getElementById('cockpitNewCtrFreeDays')?.value) || 14;

  if (!containerNumber) {
    alert('Please enter a Container Number.');
    return;
  }

  try {
    const res = await fetch(`/api/jobs/${activeCockpitJob.id}/containers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ containerNumber, containerType, sealNumber, freeDays })
    });
    if (res.ok) {
      document.getElementById('cockpitNewCtrNo').value = '';
      document.getElementById('cockpitNewCtrSeal').value = '';
      await loadJobCockpit(activeCockpitJob.id);
      switchCockpitTab('containers');
    }
  } catch (err) {
    console.error('Error adding container:', err);
  }
}

async function toggleContainerEmptyReturn(ctrId) {
  if (!activeCockpitJob) return;
  const today = new Date().toISOString().split('T')[0];
  const returnDate = prompt(`Confirm Empty Container Return for "${ctrId}"?\n\nEnter Return Date (YYYY-MM-DD):`, today);
  if (returnDate === null) return;
  const interchangeNote = prompt('Optional Interchange Receipt # / Return Note (or leave blank):', '') || '';

  try {
    const res = await fetch(`/api/jobs/${activeCockpitJob.id}/containers/${encodeURIComponent(ctrId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        emptyReturned: true,
        returnDate: returnDate.trim() || today,
        interchangeReceipt: interchangeNote.trim() || null
      })
    });
    if (res.ok) {
      await loadJobCockpit(activeCockpitJob.id);
      switchCockpitTab('containers');
    }
  } catch (err) {
    console.error('Error updating container:', err);
  }
}

function setCockpitDepositsPage(pageNum) {
  cockpitDepositsPage = pageNum;
  if (activeCockpitJob) renderCockpitDeposits(activeCockpitJob.deposits || []);
}

function renderCockpitDeposits(deposits) {
  const tbody = document.getElementById('cockpitDepositsTable');
  if (!tbody) return;
  tbody.innerHTML = '';

  const total = deposits.length;
  const pageSize = cockpitDepositsPageSize;
  const totalPages = Math.ceil(total / pageSize) || 1;
  if (cockpitDepositsPage > totalPages) cockpitDepositsPage = totalPages;
  if (cockpitDepositsPage < 1) cockpitDepositsPage = 1;

  const startIndex = (cockpitDepositsPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, total);
  const pageItems = deposits.slice(startIndex, endIndex);

  const countEl = document.getElementById('cockpitDepositsEntriesCount');
  if (countEl) {
    countEl.textContent = total > 0
      ? `Showing ${startIndex + 1} to ${endIndex} of ${total} deposits`
      : 'Showing 0 of 0 deposits';
  }

  renderPaginationControls('cockpitDepositsPaginationControls', cockpitDepositsPage, totalPages, 'setCockpitDepositsPage');

  if (pageItems.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center py-6 text-slate-400 italic">No deposit or CPO records for this file.</td></tr>`;
    refreshIcons();
    return;
  }

  pageItems.forEach((dep) => {
    const tr = document.createElement('tr');
    tr.className = 'border-b border-slate-100';

    const isHeld = dep.status === 'HELD';
    const statusBadge = isHeld
      ? '<span class="badge-pill badge-held">🟡 HELD AT BANK</span>'
      : '<span class="badge-pill badge-paid">🟢 RETURNED TO CLIENT</span>';

    const actionBtn = isHeld && dep.category === 'GUARANTEE_CPO'
      ? `<button onclick="openReturnCpoModalByCpoId('${dep.id}')" class="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-2.5 py-1 rounded shadow-xs flex items-center gap-1 mx-auto cursor-pointer">
          <i data-lucide="corner-up-left" class="w-3 h-3"></i>
          <span>Return CPO</span>
        </button>`
      : `<span class="text-[11px] text-slate-400 font-semibold">Settled</span>`;

    const returnDetails = dep.returnedTo
      ? `<div class="text-[11px] text-emerald-800 font-bold">To: ${dep.returnedTo}</div>
         <div class="text-[10px] text-slate-500">Date: ${dep.returnDate || ''}</div>`
      : `<span class="text-[11px] text-slate-400 italic">Held in Vault</span>`;

    const depAttachBtn = dep.attachment?.dataUrl
      ? `<button onclick="openViewAttachmentModal('deposit', '${dep.id}')" class="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-2 py-0.5 rounded transition">
           <i data-lucide="image" class="w-3 h-3"></i>
           <span>View Receipt</span>
         </button>`
      : '';

    tr.innerHTML = `
      <td class="font-semibold text-slate-700 text-xs">${dep.date}</td>
      <td><span class="font-bold text-xs ${dep.category === 'GUARANTEE_CPO' ? 'text-amber-800' : 'text-sky-800'}">${dep.type}</span></td>
      <td>
        <span class="bg-slate-100 text-slate-800 px-2 py-0.5 rounded text-xs font-semibold">${escapeHtml(dep.bank || '')}</span>
        <div class="text-[10px] font-semibold text-sky-700 mt-0.5">${escapeHtml(dep.depositedBy || 'By Nohada')}</div>
      </td>
      <td class="font-black text-slate-900 text-xs tabular-nums">${Number(dep.amount).toLocaleString()}.00 ETB</td>
      <td>
        <div class="text-xs text-slate-600">${dep.purpose || ''}</div>
        ${depAttachBtn}
      </td>
      <td>${statusBadge}</td>
      <td>${returnDetails}</td>
      <td class="text-center">${actionBtn}</td>
    `;
    tbody.appendChild(tr);
  });

  refreshIcons();
}

function setCockpitExpensesPage(pageNum) {
  cockpitExpensesPage = pageNum;
  if (activeCockpitJob) renderCockpitExpenses(activeCockpitJob.expenses || []);
}

function renderCockpitExpenses(expenses) {
  const tbody = document.getElementById('cockpitExpensesTable');
  if (!tbody) return;
  tbody.innerHTML = '';

  const total = expenses.length;
  const pageSize = cockpitExpensesPageSize;
  const totalPages = Math.ceil(total / pageSize) || 1;
  if (cockpitExpensesPage > totalPages) cockpitExpensesPage = totalPages;
  if (cockpitExpensesPage < 1) cockpitExpensesPage = 1;

  const startIndex = (cockpitExpensesPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, total);
  const pageItems = expenses.slice(startIndex, endIndex);

  const countEl = document.getElementById('cockpitExpensesEntriesCount');
  if (countEl) {
    countEl.textContent = total > 0
      ? `Showing ${startIndex + 1} to ${endIndex} of ${total} expenses`
      : 'Showing 0 of 0 expenses';
  }

  renderPaginationControls('cockpitExpensesPaginationControls', cockpitExpensesPage, totalPages, 'setCockpitExpensesPage');

  if (pageItems.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center py-6 text-slate-400 italic">No disbursed expenses recorded for this file.</td></tr>`;
    refreshIcons();
    return;
  }

  pageItems.forEach((exp) => {
    const tr = document.createElement('tr');
    tr.className = 'border-b border-slate-100';

    const currencyBadge = exp.currency && exp.currency !== 'ETB'
      ? `<div class="text-[10px] font-mono text-slate-500">${Number(exp.originalAmount || 0).toLocaleString()} ${exp.currency} @ ${exp.exchangeRate || 1}</div>`
      : '';
    const ctrBadge = exp.containerRef
      ? `<div class="text-[10px] font-mono text-sky-700">Ctr: ${exp.containerRef}</div>`
      : '';
    const expAttachBtn = exp.attachment?.dataUrl
      ? `<button onclick="openViewAttachmentModal('expense', '${exp.id}')" class="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-2 py-0.5 rounded transition">
           <i data-lucide="image" class="w-3 h-3"></i>
           <span>View Receipt</span>
         </button>`
      : '';

    tr.innerHTML = `
      <td class="font-semibold text-slate-700 text-xs">${exp.date}</td>
      <td><span class="bg-rose-50 text-rose-800 border border-rose-200 px-2 py-0.5 rounded text-xs font-bold">${exp.category}</span></td>
      <td>
        <div class="text-xs text-slate-800 font-medium">${exp.description}</div>
        ${ctrBadge}
      </td>
      <td>
        <div class="font-black text-rose-700 text-xs tabular-nums">${Number(exp.amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</div>
        ${currencyBadge}
      </td>
      <td><span class="text-xs text-slate-600 font-medium">${exp.paidTo || ''}</span></td>
      <td>
        <div class="font-mono text-[11px] text-slate-500">${exp.receiptNo || '-'}</div>
        ${expAttachBtn}
      </td>
    `;
    tbody.appendChild(tr);
  });

  refreshIcons();
}

function renderCockpitDocuments(docs) {
  const container = document.getElementById('documentsChecklistContainer');
  if (!container) return;
  container.innerHTML = '';

  const jobRef = activeCockpitJob ? (activeCockpitJob.fileRefNumber || activeCockpitJob.id) : '';
  let checklist = Array.isArray(docs) && docs.length > 0 ? docs : [];

  // If job documents are missing or empty, search matching reception entry by File Ref Number
  if (checklist.length === 0 && jobRef) {
    const cleanRef = jobRef.replace(/-/g, '/').toLowerCase();
    const matchedRec = (receptionEntries || []).find(r =>
      (r.id || '').toLowerCase() === cleanRef ||
      (r.bookingRef || '').toLowerCase() === cleanRef ||
      (r.convertedFileRef || '').toLowerCase() === cleanRef
    );
    if (matchedRec && Array.isArray(matchedRec.documents)) {
      checklist = matchedRec.documents;
    }
  }

  // If still empty, fall back to CHECKLIST_DOC_NAMES template
  if (checklist.length === 0) {
    checklist = CHECKLIST_DOC_NAMES.map(d => ({ ...d, status: 'PENDING', fileUrl: '' }));
  }

  const uploadedCount = checklist.filter(d => (d.status || '').toUpperCase() === 'UPLOADED' || (d.status || '').toLowerCase() === 'verified' || (d.fileUrl && d.fileUrl.trim().length > 0)).length;
  const badgeEl = document.getElementById('cockpitDocProgressBadge');
  if (badgeEl) badgeEl.textContent = `${uploadedCount}/10 Documents Verified`;

  CHECKLIST_DOC_NAMES.forEach((dMeta) => {
    const doc = checklist.find(d => d.code === dMeta.code || (d.code || '').toUpperCase() === (dMeta.code || '').toUpperCase()) || { ...dMeta, status: 'PENDING', fileUrl: '' };
    const isUploaded = (doc.status || '').toUpperCase() === 'UPLOADED' || (doc.status || '').toLowerCase() === 'verified' || (doc.fileUrl && doc.fileUrl.trim().length > 0);
    const isImage = isUploaded && ((doc.fileUrl && doc.fileUrl.startsWith('data:image/')) || /\.(jpg|jpeg|png|gif|webp)$/i.test(doc.fileName || doc.fileUrl || ''));
    const safeRef = (jobRef || '').replace(/\//g, '-');

    const card = document.createElement('div');
    card.className = `p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
      isUploaded ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-200'
    }`;

    const viewBtn = isUploaded ? (
      isImage ? `
        <button onclick="previewImageDocByCode('${safeRef}', '${doc.code}')" class="px-2.5 py-1.5 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold text-[11px] flex items-center gap-1 transition shadow-xs cursor-pointer">
          <i data-lucide="eye" class="w-3.5 h-3.5"></i>
          <span>View Image</span>
        </button>
      ` : `
        <button onclick="downloadDocByCode('${safeRef}', '${doc.code}')" class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1 transition shadow-xs cursor-pointer">
          <i data-lucide="download" class="w-3.5 h-3.5"></i>
          <span>Download File</span>
        </button>
      `
    ) : '';

    card.innerHTML = `
      <div class="flex items-center gap-3">
        <div class="w-8 h-8 rounded-lg ${isUploaded ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-700'} flex items-center justify-center font-bold text-xs flex-shrink-0">
          ${doc.code}
        </div>
        <div>
          <div class="font-bold text-xs text-slate-900">${doc.name || dMeta.name}</div>
          <div class="text-[10px] text-slate-500 mt-0.5">${isUploaded ? `📎 ${doc.fileName || 'document.pdf'} • Uploaded` : 'Pending Reception / Client Upload'}</div>
        </div>
      </div>
      <div class="flex items-center gap-2">
        ${viewBtn}
        <label class="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-[11px] flex items-center gap-1 cursor-pointer transition">
          <i data-lucide="upload" class="w-3.5 h-3.5 text-slate-500"></i>
          <span>${isUploaded ? 'Replace' : 'Upload'}</span>
          <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.gif" onchange="uploadSingleReceptionDoc('${safeRef}', '${doc.code}', event)" class="hidden">
        </label>
      </div>
    `;
    container.appendChild(card);
  });

  refreshIcons();
}

async function uploadVaultDocument(docCode, event) {
  if (!activeCockpitJob) return;
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const dataUrl = await compressImageFile(file);
    const res = await fetch(`/api/jobs/${activeCockpitJob.id}/document`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        docCode,
        status: 'verified',
        attachment: { name: file.name, dataUrl }
      })
    });
    if (res.ok) {
      await loadJobCockpit(activeCockpitJob.id);
      switchCockpitTab('documents');
    }
  } catch (err) {
    console.error('Error uploading vault document:', err);
    alert('Could not upload document image.');
  }
}

// -----------------------------------------------------------------------------
// 3b. INTERACTIVE 7-STAGE PIPELINE ENGINE
// -----------------------------------------------------------------------------
const STAGES_CONFIG = [
  { step: 1, title: '1. Doc Received', getSub: j => (j.documents ? `${j.documents.filter(d=>d.status==='verified').length}/10 Docs` : 'Verified') },
  { step: 2, title: '2. At Djibouti', getSub: j => (j.vesselName ? j.vesselName.split(' ')[0] + ' ' + (j.vesselName.split(' ')[1] || '') : 'Discharged') },
  { step: 3, title: '3. Mojo Transit', getSub: j => `${j.operationPort || 'MOJ'} Dry Port` },
  { step: 4, title: '4. eCMS Declared', getSub: j => (j.declaration?.decNumber ? j.declaration.decNumber : 'Dec Pending') },
  { step: 5, title: '5. Tax Paid', getSub: j => (j.declaration?.taxBreakdown?.totalTaxPaid ? `${Number(j.declaration.taxBreakdown.totalTaxPaid).toLocaleString()} ETB` : 'Assessing') },
  { step: 6, title: '6. Cargo Cleared', getSub: j => (j.status === 'Cleared' ? 'Released Mojo' : 'Inspection') },
  { step: 7, title: '7. Interchange', getSub: j => (j.cpoStatus === 'RETURNED' ? 'CPO Returned' : 'Box In-Hand') }
];

function renderCockpitStepper(job) {
  const container = document.getElementById('cockpitStepperContainer');
  if (!container || !job) return;
  container.innerHTML = '';

  const currentStep = Number(job.statusStep) || (job.status === 'Cleared' ? 6 : 2);
  const badge = document.getElementById('cockpitCurrentStageBadge');
  if (badge) {
    const activeCfg = STAGES_CONFIG[currentStep - 1] || STAGES_CONFIG[1];
    badge.textContent = `Stage ${currentStep}: ${activeCfg.title.split('. ')[1]}`;
  }

  STAGES_CONFIG.forEach((cfg) => {
    const isCompleted = cfg.step < currentStep;
    const isCurrent = cfg.step === currentStep;
    const isPending = cfg.step > currentStep;

    const div = document.createElement('div');
    div.className = `p-2.5 rounded-lg border text-center cursor-pointer transition-all duration-150 select-none hover:shadow-xs ${
      isCurrent
        ? 'border-sky-500 bg-sky-50 text-sky-950 ring-2 ring-sky-400 font-bold'
        : isCompleted
        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
        : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
    }`;
    div.onclick = () => setCockpitStage(cfg.step);
    div.title = `Click to set progress to Stage ${cfg.step}: ${cfg.title}`;

    const iconHtml = isCompleted
      ? '<div class="stepper-circle bg-emerald-600 text-white mx-auto mb-1.5 text-xs font-bold">✓</div>'
      : isCurrent
      ? `<div class="stepper-circle bg-sky-600 text-white mx-auto mb-1.5 text-xs font-bold ring-2 ring-sky-300">${cfg.step}</div>`
      : `<div class="stepper-circle bg-slate-300 text-slate-700 mx-auto mb-1.5 text-xs font-bold">${cfg.step}</div>`;

    const subColor = isCurrent ? 'text-sky-700 font-bold' : isCompleted ? 'text-emerald-700' : 'text-slate-400';

    div.innerHTML = `
      ${iconHtml}
      <div class="font-bold text-[11px] leading-tight truncate">${cfg.title}</div>
      <div class="text-[10px] ${subColor} mt-0.5 truncate">${cfg.getSub(job)}</div>
    `;

    container.appendChild(div);
  });
}

async function setCockpitStage(stageNum) {
  if (!activeCockpitJob) return;
  const currentStep = Number(activeCockpitJob.statusStep) || 2;
  const targetCfg = STAGES_CONFIG[stageNum - 1];
  const currentCfg = STAGES_CONFIG[currentStep - 1];
  if (stageNum === currentStep) return;

  const ok = confirm(`Move shipment progress from "${currentCfg ? currentCfg.title : 'Stage ' + currentStep}" to "${targetCfg ? targetCfg.title : 'Stage ' + stageNum}"?`);
  if (!ok) return;

  try {
    const res = await fetch(`/api/jobs/${activeCockpitJob.id}/stage`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: stageNum })
    });
    if (res.ok) {
      const data = await res.json();
      activeCockpitJob.statusStep = stageNum;
      activeCockpitJob.status = data.job.status;
      renderCockpitStepper(activeCockpitJob);
      const statusBadge = document.getElementById('cockpitStatusBadge');
      if (statusBadge) statusBadge.textContent = activeCockpitJob.status.toUpperCase();
      await loadDashboardData();
    }
  } catch (e) {
    console.error('Error updating stage:', e);
  }
}

async function advanceCockpitStage() {
  if (!activeCockpitJob) return;
  const currentStep = Number(activeCockpitJob.statusStep) || 2;
  if (currentStep >= 7) {
    alert('This job file is already at the final stage (Interchange / Closed).');
    return;
  }
  await setCockpitStage(currentStep + 1);
}

let currentTaxJobRef = '';

async function loadTaxView() {
  if (!currentJobs || currentJobs.length === 0) {
    try {
      const res = await fetch('/api/jobs');
      if (res.ok) currentJobs = await res.json();
    } catch (e) {}
  }

  const selectEl = document.getElementById('taxFileRefSelect');
  if (selectEl) {
    const jobs = currentJobs || [];
    let options = `<option value="">— Select active Job File Ref No. —</option>`;
    options += jobs.map(j => {
      const ref = j.fileRefNumber || j.id;
      const isSelected = activeCockpitJob && (activeCockpitJob.fileRefNumber === ref || activeCockpitJob.id === ref);
      return `<option value="${escapeHtml(ref)}" ${isSelected ? 'selected' : ''}>${escapeHtml(ref)} — ${escapeHtml(j.consignee?.name || 'Client')}</option>`;
    }).join('');
    selectEl.innerHTML = options;

    if (selectEl.value) {
      loadTaxEstimatorForJob(selectEl.value);
    }
  }

  recalculateTaxTable();
}

function loadTaxEstimatorForJob(fileRef) {
  currentTaxJobRef = fileRef;
  const job = (currentJobs || []).find(j => (j.fileRefNumber || j.id) === fileRef);
  const clientDisplay = document.getElementById('taxClientDisplay');

  if (job && clientDisplay) {
    clientDisplay.value = `${job.consignee?.name || 'Client'} (${job.consignee?.phone || 'No phone'})`;
    if (job.cargoDescription && taxItems.length > 0) {
      taxItems[0].name = job.cargoDescription;
    }
    if (job.exchangeRate) {
      const rateInp = document.getElementById('taxExchangeRate');
      if (rateInp) rateInp.value = job.exchangeRate;
    }
  } else if (clientDisplay) {
    clientDisplay.value = '';
  }
  recalculateTaxTable();
}

async function searchEthiopiaCustomsHsTariff(q) {
  const box = document.getElementById('taxHsSearchResults');
  if (!box) return;

  if (!q || !q.trim()) {
    box.classList.add('hidden');
    return;
  }

  try {
    const res = await fetch(`/api/customs/hs-search?q=${encodeURIComponent(q.trim())}`);
    const data = await res.json();

    if (data.success && Array.isArray(data.items) && data.items.length > 0) {
      box.innerHTML = data.items.map(t => `
        <div onclick="selectHsTariffItem('${escapeHtml(t.hsCode)}', '${escapeHtml(t.descriptionEn)}', ${t.duty}, ${t.excise}, ${t.surtax}, ${t.socialWelfare}, ${t.vat}, ${t.withholding})" class="p-2.5 hover:bg-sky-50 cursor-pointer transition flex items-center justify-between">
          <div>
            <div class="font-bold font-mono text-sky-800 text-xs">${escapeHtml(t.hsCode)} — ${escapeHtml(t.descriptionEn)}</div>
            <div class="text-[10px] text-slate-500 mt-0.5">${escapeHtml(t.descriptionAm || '')}</div>
          </div>
          <div class="flex gap-1 font-mono text-[9.5px] font-bold text-slate-600 shrink-0">
            <span class="px-1.5 py-0.5 rounded bg-sky-100 text-sky-800">Duty ${t.duty}%</span>
            <span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">VAT ${t.vat}%</span>
          </div>
        </div>
      `).join('');
      box.classList.remove('hidden');
    } else {
      box.classList.add('hidden');
    }
  } catch (err) {
    console.error('HS search error:', err);
  }
}

function selectHsTariffItem(hsCode, name, duty, excise, surtax, socialWelfare, vat, withholding) {
  const box = document.getElementById('taxHsSearchResults');
  if (box) box.classList.add('hidden');

  if (taxItems.length > 0) {
    const first = taxItems[0];
    first.hsCode = hsCode;
    first.name = name;
    first.dutyRate = duty / 100;
    first.exciseRate = excise / 100;
    first.surtaxRate = surtax / 100;
    first.socialRate = socialWelfare / 100;
    first.vatRate = vat / 100;
    first.whtRate = withholding / 100;
  } else {
    taxItems.push({
      id: Date.now(),
      hsCode,
      name,
      qty: 1,
      invoUsd: 1000,
      fobUsd: 1000,
      frtEtb: 0,
      insEtb: 0,
      otherEtb: 0,
      dutyRate: duty / 100,
      exciseRate: excise / 100,
      surtaxRate: surtax / 100,
      socialRate: socialWelfare / 100,
      vatRate: vat / 100,
      whtRate: withholding / 100
    });
  }

  const searchInp = document.getElementById('taxHsSearchInput');
  if (searchInp) searchInp.value = `${hsCode} - ${name}`;

  showToast(`Applied Official Ethiopian Customs Tariff for HS Code ${hsCode}!`, 'success');
  recalculateTaxTable();
}

async function syncTaxEstimatorToCockpit() {
  const fileRef = document.getElementById('taxFileRefSelect')?.value || currentTaxJobRef;
  if (!fileRef) {
    showToast('Please select a Job File Ref No. first', 'warning');
    return;
  }

  const job = (currentJobs || []).find(j => (j.fileRefNumber || j.id) === fileRef) || activeCockpitJob;
  if (!job) {
    showToast('Selected Job File not found', 'error');
    return;
  }

  const safeId = (job.id || job.fileRefNumber || '').replace(/\//g, '-');
  const totalTax = Number(document.getElementById('taxGrandTotal')?.textContent?.replace(/[^0-9.]/g, '') || 0);

  try {
    const res = await fetch(`/api/jobs/${safeId}/declaration`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        duty: Number(document.getElementById('taxGrandDuty')?.textContent?.replace(/,/g, '') || 0),
        excise: Number(document.getElementById('taxGrandExcise')?.textContent?.replace(/,/g, '') || 0),
        surtax: Number(document.getElementById('taxGrandSurtax')?.textContent?.replace(/,/g, '') || 0),
        socialWelfare: Number(document.getElementById('taxGrandSocial')?.textContent?.replace(/,/g, '') || 0),
        vat: Number(document.getElementById('taxGrandVat')?.textContent?.replace(/,/g, '') || 0),
        withholding: Number(document.getElementById('taxGrandWht')?.textContent?.replace(/,/g, '') || 0),
        totalTaxPaid: totalTax
      })
    });

    const data = await res.json();
    if (data.success || res.ok) {
      showToast(`Customs Assessment synced to Job Cockpit (${job.fileRefNumber})! Total Tax: ${totalTax.toLocaleString()} ETB`, 'success');
      await loadJobCockpit(job.id);
      switchView('cockpit');
    } else {
      showToast(data.error || 'Failed to sync to cockpit', 'error');
    }
  } catch (err) {
    showToast('Error syncing to cockpit: ' + err.message, 'error');
  }
}
function renderCockpitTaxAssessment(job) {
  if (!job) return;
  const dec = job.declaration || {};
  const tax = dec.taxBreakdown || {};

  // Headers
  const decEl = document.getElementById('assessmentDecNo');
  if (decEl) decEl.textContent = dec.decNumber || 'Pending Dec';

  const regEl = document.getElementById('assessmentRegNo');
  if (regEl) regEl.textContent = dec.regNumber || dec.decNumber || '—';

  const noticeEl = document.getElementById('assessmentNoticeNo');
  if (noticeEl) noticeEl.textContent = dec.assessmentNo || '—';

  const rcpEl = document.getElementById('assessmentReceiptNo');
  if (rcpEl) rcpEl.textContent = tax.receiptNo || dec.receiptNo || 'Pending';

  const rateEl = document.getElementById('assessmentExRate');
  if (rateEl) rateEl.textContent = job.exchangeRate ? `${job.exchangeRate} ETB/USD` : '—';

  const modeEl = document.getElementById('assessmentMode');
  if (modeEl) modeEl.textContent = tax.mode || 'CASH';

  const badgeEl = document.getElementById('assessmentStatusBadge');
  if (badgeEl) {
    const isPaid = (job.statusStep >= 5 || job.status === 'Cleared');
    badgeEl.className = isPaid ? 'badge-pill badge-paid' : 'badge-pill badge-held';
    badgeEl.textContent = isPaid ? 'PAID IN FULL' : 'ASSESSMENT PENDING';
  }

  // Row values (real data only — no hardcoded job fallbacks)
  const duty = Number(tax.importDuty || 0);
  const excise = Number(tax.exciseTax || 0);
  const surtax = Number(tax.surtax || 0);
  const social = Number(tax.socialWelfareTax || 0);
  const vat = Number(tax.vat || 0);
  const wht = Number(tax.withholdingTax || 0);
  let total = Number(tax.totalTaxPaid || dec.customsTaxTotal || (duty + excise + surtax + social + vat + wht));
  if (!total) {
    total = (job.expenses || [])
      .filter(e => (e.category || '').toLowerCase().includes('customs'))
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
  }

  if (document.getElementById('taxNoticeImport')) document.getElementById('taxNoticeImport').textContent = duty.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (document.getElementById('taxNoticeExcise')) document.getElementById('taxNoticeExcise').textContent = excise.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (document.getElementById('taxNoticeSurtax')) document.getElementById('taxNoticeSurtax').textContent = surtax.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (document.getElementById('taxNoticeSocial')) document.getElementById('taxNoticeSocial').textContent = social.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (document.getElementById('taxNoticeVat')) document.getElementById('taxNoticeVat').textContent = vat.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (document.getElementById('taxNoticeWht')) document.getElementById('taxNoticeWht').textContent = wht.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (document.getElementById('taxNoticeTotal')) document.getElementById('taxNoticeTotal').textContent = `${total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;

  // Blue jacket header tax total sync
  const headerTax = document.getElementById('cockpitCustomsTax');
  if (headerTax) headerTax.textContent = `${total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
}

function openEditAssessmentModal() {
  if (!activeCockpitJob) return;
  const dec = activeCockpitJob.declaration || {};
  const tax = dec.taxBreakdown || {};

  document.getElementById('editDecNumber').value = dec.decNumber || '';
  document.getElementById('editReceiptNo').value = tax.receiptNo || dec.receiptNo || '';
  if (document.getElementById('editRegNumber')) document.getElementById('editRegNumber').value = dec.regNumber || '';
  if (document.getElementById('editAssessmentNo')) document.getElementById('editAssessmentNo').value = dec.assessmentNo || '';
  if (document.getElementById('editExRate')) document.getElementById('editExRate').value = activeCockpitJob.exchangeRate || '';
  document.getElementById('editPaymentMode').value = tax.mode || 'CASH';
  document.getElementById('editDuty').value = tax.importDuty || 0;
  document.getElementById('editExcise').value = tax.exciseTax || 0;
  document.getElementById('editSurtax').value = tax.surtax || 0;
  document.getElementById('editSocialWelfare').value = tax.socialWelfareTax || 0;
  document.getElementById('editVat').value = tax.vat || 0;
  document.getElementById('editWithholding').value = tax.withholdingTax || 0;

  document.getElementById('modalEditAssessment').classList.remove('hidden');
}

function calculateModalAssessmentTotal() {
  const duty = Number(document.getElementById('editDuty').value) || 0;
  const excise = Number(document.getElementById('editExcise').value) || 0;
  const surtax = Number(document.getElementById('editSurtax').value) || 0;
  const social = Number(document.getElementById('editSocialWelfare').value) || 0;
  const vat = Number(document.getElementById('editVat').value) || 0;
  const wht = Number(document.getElementById('editWithholding').value) || 0;
  const sum = duty + excise + surtax + social + vat + wht;
  alert(`Calculated Total Customs Tax: ${sum.toLocaleString()} ETB`);
  return sum;
}

async function submitAssessmentUpdate() {
  if (!activeCockpitJob) return;
  const decNumber = document.getElementById('editDecNumber').value.trim();
  const receiptNo = document.getElementById('editReceiptNo').value.trim();
  const regNumber = document.getElementById('editRegNumber')?.value.trim() || '';
  const assessmentNo = document.getElementById('editAssessmentNo')?.value.trim() || '';
  const exchangeRate = document.getElementById('editExRate')?.value || '';
  const mode = document.getElementById('editPaymentMode').value;
  const duty = Number(document.getElementById('editDuty').value) || 0;
  const excise = Number(document.getElementById('editExcise').value) || 0;
  const surtax = Number(document.getElementById('editSurtax').value) || 0;
  const socialWelfare = Number(document.getElementById('editSocialWelfare').value) || 0;
  const vat = Number(document.getElementById('editVat').value) || 0;
  const withholding = Number(document.getElementById('editWithholding').value) || 0;
  const totalTaxPaid = duty + excise + surtax + socialWelfare + vat + withholding;

  try {
    const res = await fetch(`/api/jobs/${activeCockpitJob.id}/tax-assessment`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        decNumber, receiptNo, regNumber, assessmentNo,
        exchangeRate: exchangeRate ? Number(exchangeRate) : undefined,
        mode, duty, excise, surtax, socialWelfare, vat, withholding, totalTaxPaid
      })
    });
    if (res.ok) {
      const data = await res.json();
      activeCockpitJob.declaration = data.declaration;
      if (exchangeRate) activeCockpitJob.exchangeRate = Number(exchangeRate);
      closeModal('modalEditAssessment');
      renderCockpitTaxAssessment(activeCockpitJob);
      renderCockpitStepper(activeCockpitJob);
      if (!document.getElementById('view-finance-desk')?.classList.contains('hidden')) {
        await selectFinJobRef(activeCockpitJob.id, true);
      }
      alert('✅ Customs Assessment Notice updated successfully!');
    }
  } catch (e) {
    console.error('Error saving tax assessment:', e);
  }
}

// Import values from Customs Tax Estimator (TAX.xlsx) into this job!
async function importFromTaxEstimatorToCockpit() {
  if (!activeCockpitJob) return;
  if (!confirm(`Import calculated tax breakdown from the Tax Estimator into file ${activeCockpitJob.fileRefNumber}?`)) return;

  // Read calculated values from the active tax estimation calculator
  const duty = Number((document.getElementById('taxGrandDuty')?.textContent || '0').replace(/,/g, '')) || 0;
  const excise = Number((document.getElementById('taxGrandExcise')?.textContent || '0').replace(/,/g, '')) || 0;
  const surtax = Number((document.getElementById('taxGrandSurtax')?.textContent || '0').replace(/,/g, '')) || 0;
  const socialWelfare = Number((document.getElementById('taxGrandSocial')?.textContent || '0').replace(/,/g, '')) || 0;
  const vat = Number((document.getElementById('taxGrandVat')?.textContent || '0').replace(/,/g, '')) || 0;
  const withholding = Number((document.getElementById('taxGrandWht')?.textContent || '0').replace(/,/g, '')) || 0;
  const exchangeRate = Number(document.getElementById('taxExchangeRate')?.value) || undefined;
  const totalTaxPaid = duty + excise + surtax + socialWelfare + vat + withholding;

  try {
    const res = await fetch(`/api/jobs/${activeCockpitJob.id}/tax-assessment`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        decNumber: activeCockpitJob.declaration?.decNumber || `DEC-${activeCockpitJob.blNumber}`,
        receiptNo: 'ESTIMATOR-CALC',
        mode: 'Telebirr / e-Payment',
        exchangeRate,
        duty, excise, surtax, socialWelfare, vat, withholding, totalTaxPaid
      })
    });
    if (res.ok) {
      const data = await res.json();
      activeCockpitJob.declaration = data.declaration;
      if (exchangeRate) activeCockpitJob.exchangeRate = exchangeRate;
      renderCockpitTaxAssessment(activeCockpitJob);
      renderCockpitStepper(activeCockpitJob);
      alert(`✅ Successfully imported ${totalTaxPaid.toLocaleString()} ETB estimated tax into ${activeCockpitJob.fileRefNumber}!`);
    }
  } catch (e) {
    console.error('Error importing tax:', e);
  }
}

// -----------------------------------------------------------------------------
// 4. CPO RETURN ACTION (HELD -> RETURNED)
// -----------------------------------------------------------------------------
let selectedDepositId = null;
let selectedReturnCpoJob = null;

async function openReturnCpoModalByCpoId(cpoId) {
  const cpo = (currentCpos || []).find(c => c.id === cpoId) || (activeCockpitJob?.deposits || []).find(d => d.id === cpoId);
  if (!cpo) {
    showToast('CPO record not found.', 'error');
    return;
  }

  const targetJobId = cpo.jobId || activeCockpitJob?.id || selectedFinDeskJobId;
  let job = null;
  if (targetJobId) {
    try {
      const res = await fetch(`/api/jobs/${targetJobId}`);
      if (res.ok) job = await res.json();
    } catch (err) {
      console.warn('Could not fetch live job for CPO return modal:', err);
    }
  }
  if (!job && activeCockpitJob && activeCockpitJob.id === targetJobId) {
    job = activeCockpitJob;
  }
  selectedReturnCpoJob = job;
  openReturnCpoModal(cpo, job);
}

function openReturnCpoModal(cpo, job) {
  selectedDepositId = cpo.id;
  const metaEl = document.getElementById('returnModalFileMeta');
  if (metaEl) {
    const fileRef = job?.fileRefNumber || cpo.fileRefNumber || '—';
    const consignee = job?.consignee?.name || cpo.consigneeName || job?.customerName || '—';
    const depBy = cpo.depositedBy || 'By Nohada';
    metaEl.innerHTML = `File Ref: <strong class="text-[#0284c7]">${escapeHtml(fileRef)}</strong> · Consignee: <strong class="text-slate-900">${escapeHtml(consignee)}</strong> · Deposited By: <strong class="text-slate-800">${escapeHtml(depBy)}</strong>`;
  }

  document.getElementById('returnModalAmount').textContent = `${Number(cpo.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
  document.getElementById('returnModalBank').textContent = cpo.bank || '—';
  document.getElementById('returnDateInput').value = new Date().toISOString().split('T')[0];
  document.getElementById('returnPersonInput').value = job?.consignee?.rep || '';
  document.getElementById('returnRemarksInput').value = '';

  // Real net balance strictly for THIS CPO's Job File
  const netBal = job ? computeJobFinancials(job).netBalance : Number(cpo.netBalance || 0);

  const warningBox = document.getElementById('returnModalDebtWarning');
  const debtAmtEl = document.getElementById('returnModalDebtAmount');

  if (netBal < 0) {
    if (warningBox) warningBox.classList.remove('hidden');
    if (debtAmtEl) debtAmtEl.textContent = `${Math.abs(netBal).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
  } else {
    if (warningBox) warningBox.classList.add('hidden');
  }

  document.getElementById('modalReturnCpo').classList.remove('hidden');
}

async function confirmReturnCpo() {
  const returnedTo = (document.getElementById('returnPersonInput').value || '').trim();
  const returnDate = document.getElementById('returnDateInput').value;
  const remarks = (document.getElementById('returnRemarksInput').value || '').trim();

  if (!returnedTo) {
    showToast('Please enter who the CPO was returned to.', 'warning');
    document.getElementById('returnPersonInput')?.focus();
    return;
  }

  const jobForCheck = selectedReturnCpoJob || activeCockpitJob;
  const netBal = jobForCheck ? computeJobFinancials(jobForCheck).netBalance : 0;

  if (netBal < 0) {
    if (!confirm(`⚠️ CLIENT OUTSTANDING DEBT WARNING!\n\nThis client owes Nohada ${Math.abs(netBal).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB.\n\nAre you sure you want to release the CPO Guarantee before settling this debt?`)) {
      return;
    }
  }

  try {
    const res = await fetch(`/api/cpo/return/${selectedDepositId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ returnedTo, returnDate, remarks })
    });

    if (res.ok) {
      closeModal('modalReturnCpo');
      showToast(`✅ CPO Guarantee successfully recorded as RETURNED to ${returnedTo}!`, 'success');
      const targetJobId = selectedReturnCpoJob?.id || activeCockpitJob?.id || selectedFinDeskJobId;
      selectedReturnCpoJob = null;
      await refreshActiveFinanceViews(targetJobId);
      await loadCpoTable();
    } else {
      showToast('Failed to update CPO status.', 'error');
    }
  } catch (err) {
    console.error('Error confirming CPO return:', err);
    showToast('Error confirming CPO return: ' + err.message, 'error');
  }
}

// -----------------------------------------------------------------------------
// 5. ADD DISBURSED EXPENSE & PAYMENT SCREENSHOT ATTACHMENTS
// -----------------------------------------------------------------------------
const pendingAttachments = { expense: null, deposit: null, petty: null, transport: null, newjobDeposit: null };

function compressImageFile(file, maxWidth = 1200, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(ev.target.result);
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function handleAttachmentSelect(event, kind) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const dataUrl = await compressImageFile(file);
    pendingAttachments[kind] = { name: file.name, dataUrl };
    const prevEl = document.getElementById(`${kind}AttachmentPreview`);
    const thumbEl = document.getElementById(`${kind}AttachmentThumb`);
    const nameEl = document.getElementById(`${kind}AttachmentName`);
    if (thumbEl) thumbEl.src = dataUrl;
    if (nameEl) nameEl.textContent = file.name;
    if (prevEl) prevEl.classList.remove('hidden');
  } catch (err) {
    console.error('Failed to process image:', err);
    alert('Could not read the selected image.');
  }
}

function clearAttachment(kind) {
  pendingAttachments[kind] = null;
  const inputEl = document.getElementById(`${kind}AttachmentInput`);
  const prevEl = document.getElementById(`${kind}AttachmentPreview`);
  const thumbEl = document.getElementById(`${kind}AttachmentThumb`);
  if (inputEl) inputEl.value = '';
  if (thumbEl) thumbEl.src = '';
  if (prevEl) prevEl.classList.add('hidden');
}

function openViewAttachmentModal(kind, itemId) {
  let item = null;
  if (kind === 'petty') {
    item = (cachedPettyCashEntries || []).find(x => x.id === itemId);
  } else if (kind === 'transport') {
    item = (cachedTransportDispatches || []).find(x => x.id === itemId);
  } else if (kind === 'vault') {
    if (!activeCockpitJob) return;
    item = (activeCockpitJob.documents || []).find(x => x.code === itemId);
  } else {
    if (!activeCockpitJob) return;
    const list = kind === 'deposit' ? (activeCockpitJob.deposits || []) : (activeCockpitJob.expenses || []);
    item = list.find(x => x.id === itemId);
  }
  if (!item || !item.attachment?.dataUrl) return;

  const titleEl = document.getElementById('viewAttachmentTitle');
  const metaEl = document.getElementById('viewAttachmentMeta');
  const imgEl = document.getElementById('viewAttachmentImg');
  const dlEl = document.getElementById('viewAttachmentDownload');

  if (titleEl) {
    titleEl.textContent = kind === 'deposit'
      ? `Deposit / CPO Receipt — ${item.bank}`
      : kind === 'petty'
        ? `Petty Cash (${item.entryType}) — ${item.accountSource}`
        : kind === 'vault'
          ? `eCMS Document (${item.code}) — ${item.name}`
          : kind === 'transport'
            ? `Transport Waybill / Doc — ${item.truckPlate || item.waybillNo}`
            : `Expense Receipt — ${item.category}`;
  }
  if (metaEl) metaEl.textContent = `${item.date || ''} • ${Number(item.amount || 0).toLocaleString()} ETB • ${item.description || item.purpose || ''}`;
  if (imgEl) imgEl.src = item.attachment.dataUrl;
  if (dlEl) {
    dlEl.href = item.attachment.dataUrl;
    dlEl.download = item.attachment.name || `receipt-${itemId}.jpg`;
  }

  document.getElementById('modalViewAttachment').classList.remove('hidden');
  refreshIcons();
}

function openExpenseModal() {
  document.getElementById('expenseAmountInput').value = '';
  if (document.getElementById('expenseOriginalAmountInput')) document.getElementById('expenseOriginalAmountInput').value = '';
  if (document.getElementById('expenseCurrencyInput')) document.getElementById('expenseCurrencyInput').value = 'ETB';
  if (document.getElementById('expenseExchangeRateInput')) document.getElementById('expenseExchangeRateInput').value = '1';
  if (document.getElementById('expenseContainerInput')) {
    document.getElementById('expenseContainerInput').value = activeCockpitJob?.containerNumber || '';
  }
  if (document.getElementById('expenseReceiptInput')) document.getElementById('expenseReceiptInput').value = '';
  document.getElementById('expenseDescriptionInput').value = '';
  document.getElementById('expensePaidToInput').value = '';
  clearAttachment('expense');
  document.getElementById('modalAddExpense').classList.remove('hidden');
}

function handleExpenseCurrencyChange() {
  const cur = document.getElementById('expenseCurrencyInput')?.value || 'ETB';
  const rateEl = document.getElementById('expenseExchangeRateInput');
  if (!rateEl) return;
  const r = (window.cachedFxRates && (window.cachedFxRates.ratesToEtb || window.cachedFxRates.rates)) || { ETB: 1, USD: 126.5, DJF: 0.71, CNY: 17.4 };
  if (cur === 'ETB') {
    rateEl.value = '1';
  } else if (cur === 'USD') {
    rateEl.value = activeCockpitJob?.exchangeRate || Number(r.USD || 126.5).toFixed(4);
  } else if (cur === 'DJF') {
    rateEl.value = Number(r.DJF || 0.71).toFixed(4);
  } else if (cur === 'CNY') {
    rateEl.value = Number(r.CNY || 17.4).toFixed(4);
  }
  recalculateExpenseEtb();
}

function recalculateExpenseEtb() {
  const orig = Number(document.getElementById('expenseOriginalAmountInput')?.value) || 0;
  const rate = Number(document.getElementById('expenseExchangeRateInput')?.value) || 1;
  const etbEl = document.getElementById('expenseAmountInput');
  if (etbEl && orig > 0) {
    etbEl.value = (orig * rate).toFixed(2);
  }
}

let isSubmittingExpense = false;

async function submitNewExpense() {
  if (isSubmittingExpense) return;

  const category = document.getElementById('expenseCategoryInput').value;
  const description = document.getElementById('expenseDescriptionInput').value.trim();
  const currency = document.getElementById('expenseCurrencyInput')?.value || 'ETB';
  const exchangeRate = Number(document.getElementById('expenseExchangeRateInput')?.value) || 1;
  const originalAmount = Number(document.getElementById('expenseOriginalAmountInput')?.value) || 0;
  const amount = document.getElementById('expenseAmountInput').value;
  const paidTo = document.getElementById('expensePaidToInput').value.trim();
  const containerRef = document.getElementById('expenseContainerInput')?.value.trim() || '';
  const receiptNo = document.getElementById('expenseReceiptInput')?.value.trim() || '';

  if (!description || !amount || Number(amount) <= 0) {
    alert('Please provide a valid description and ETB amount.');
    return;
  }
  if (!pendingAttachments.expense) {
    alert('⚠️ Payment Screenshot / Receipt is REQUIRED!\n\nPlease attach the bank or WhatsApp payment screenshot before recording this expense.');
    return;
  }

  const finVisible = !document.getElementById('view-finance-desk')?.classList.contains('hidden');
  const jobId = finVisible
    ? (document.getElementById('finJobRefSelect')?.value || activeCockpitJob?.id || '')
    : (activeCockpitJob?.id || document.getElementById('finJobRefSelect')?.value || '');
  if (!jobId) {
    alert('Please select a File Ref No. first.');
    return;
  }
  isSubmittingExpense = true;

  try {
    const res = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobId, category, description,
        currency,
        originalAmount: originalAmount || Number(amount),
        exchangeRate,
        amount: Number(amount),
        paidTo,
        containerRef: containerRef || null,
        receiptNo: receiptNo || undefined,
        attachment: pendingAttachments.expense
      })
    });

    if (res.ok) {
      clearAttachment('expense');
      closeModal('modalAddExpense');
      showToast('✅ Job Expense successfully added! Net balance automatically updated.', 'success');
      await refreshActiveFinanceViews(jobId);
    }
  } catch (err) {
    console.error('Error adding expense:', err);
  } finally {
    isSubmittingExpense = false;
  }
}

// -----------------------------------------------------------------------------
// 6. ADD DEPOSIT / CPO
// -----------------------------------------------------------------------------
function openDepositModal() {
  document.getElementById('depositAmountInput').value = '';
  document.getElementById('depositPurposeInput').value = '';
  const bankOther = document.getElementById('depositBankOtherInput');
  if (bankOther) {
    bankOther.value = '';
    bankOther.classList.add('hidden');
  }
  const bySel = document.getElementById('depositByInput');
  if (bySel) bySel.value = 'By Nohada';
  const byOther = document.getElementById('depositByOtherInput');
  if (byOther) {
    byOther.value = '';
    byOther.classList.add('hidden');
  }
  document.getElementById('depositBankInput').value = 'Bank of Abyssinia (BOA)';
  clearAttachment('deposit');
  document.getElementById('modalAddDeposit').classList.remove('hidden');
}

let isSubmittingDeposit = false;

async function submitNewDeposit() {
  if (isSubmittingDeposit) return;

  const category = document.getElementById('depositCategoryInput').value;
  const type = document.getElementById('depositTypeInput').value;
  let bank = document.getElementById('depositBankInput').value;
  if (bank === 'Other') {
    const customBank = (document.getElementById('depositBankOtherInput')?.value || '').trim();
    if (!customBank) {
      alert('Please enter the custom bank name.');
      return;
    }
    bank = customBank;
  }

  let depositedBy = document.getElementById('depositByInput')?.value || 'By Nohada';
  if (depositedBy === 'By Others') {
    const customBy = (document.getElementById('depositByOtherInput')?.value || '').trim();
    if (!customBy) {
      alert('Please specify who made the deposit.');
      document.getElementById('depositByOtherInput')?.focus();
      return;
    }
    depositedBy = customBy;
  }

  const amount = document.getElementById('depositAmountInput').value;
  const purpose = document.getElementById('depositPurposeInput').value;

  if (!amount || Number(amount) <= 0) {
    alert('Please provide a valid deposit amount.');
    return;
  }
  if (!pendingAttachments.deposit) {
    alert('⚠️ CPO / Bank Payment Screenshot is REQUIRED!\n\nPlease attach the bank or WhatsApp receipt screenshot before registering this deposit.');
    return;
  }

  const finVisible = !document.getElementById('view-finance-desk')?.classList.contains('hidden');
  const jobId = finVisible
    ? (document.getElementById('finJobRefSelect')?.value || activeCockpitJob?.id || '')
    : (activeCockpitJob?.id || document.getElementById('finJobRefSelect')?.value || '');
  if (!jobId) {
    alert('Please select a File Ref No. first.');
    return;
  }
  isSubmittingDeposit = true;

  try {
    const res = await fetch('/api/cpo/deposit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobId, category, type, bank, depositedBy, amount, purpose,
        attachment: pendingAttachments.deposit
      })
    });

    if (res.ok) {
      clearAttachment('deposit');
      closeModal('modalAddDeposit');
      showToast(`✅ Client Deposit (${depositedBy}) successfully registered!`, 'success');
      await refreshActiveFinanceViews(jobId);
    }
  } catch (err) {
    console.error('Error adding deposit:', err);
  } finally {
    isSubmittingDeposit = false;
  }
}

// -----------------------------------------------------------------------------
// 7. TAX ESTIMATION CALCULATOR (TAX.xlsx DIGITAL TWIN)
// -----------------------------------------------------------------------------
let taxItems = [];

async function initTaxEstimatorTable() {
  await recalculateTaxTable();
}

async function recalculateTaxTable() {
  const rateInput = document.getElementById('taxExchangeRate');
  const rate = rateInput ? Number(rateInput.value) || 125.50 : 125.50;

  try {
    const res = await fetch('/api/tax/estimate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ exchangeRate: rate, items: taxItems })
    });

    if (res.ok) {
      const data = await res.json();
      renderTaxSpreadsheet(data.items, data.totals);
    }
  } catch (err) {
    console.error('Error recalculating tax:', err);
  }
}

function openAddCargoModal() {
  if (document.getElementById('cargoHsCodeInput')) document.getElementById('cargoHsCodeInput').value = '';
  document.getElementById('cargoDescInput').value = '';
  document.getElementById('cargoQtyInput').value = '';
  document.getElementById('cargoUnitPriceInput').value = '';
  document.getElementById('cargoFreightInput').value = '';
  document.getElementById('cargoInsuranceInput').value = '';
  document.getElementById('cargoOtherInput').value = '';
  if (document.getElementById('cargoDutyRateInput')) document.getElementById('cargoDutyRateInput').value = '35';
  if (document.getElementById('cargoExciseRateInput')) document.getElementById('cargoExciseRateInput').value = '5';
  if (document.getElementById('cargoSurtaxRateInput')) document.getElementById('cargoSurtaxRateInput').value = '10';
  if (document.getElementById('cargoSocialRateInput')) document.getElementById('cargoSocialRateInput').value = '3';
  document.getElementById('modalAddCargo').classList.remove('hidden');
}

function submitNewCargoItem() {
  const hsCode = (document.getElementById('cargoHsCodeInput')?.value || '').trim();
  const desc = document.getElementById('cargoDescInput').value.trim();
  const qty = Number(document.getElementById('cargoQtyInput').value) || 1;
  const unitPriceUsd = Number(document.getElementById('cargoUnitPriceInput').value) || 0;
  const freightEtb = Number(document.getElementById('cargoFreightInput').value) || 0;
  const insuranceEtb = Number(document.getElementById('cargoInsuranceInput').value) || 0;
  const otherEtb = Number(document.getElementById('cargoOtherInput').value) || 0;
  const dutyRate = (Number(document.getElementById('cargoDutyRateInput')?.value ?? 35)) / 100;
  const exciseRate = (Number(document.getElementById('cargoExciseRateInput')?.value ?? 5)) / 100;
  const surtaxRate = (Number(document.getElementById('cargoSurtaxRateInput')?.value ?? 10)) / 100;
  const socialRate = (Number(document.getElementById('cargoSocialRateInput')?.value ?? 3)) / 100;

  if (!desc) {
    alert('Please enter cargo description.');
    return;
  }

  const newItem = {
    id: Date.now(),
    hsCode,
    description: desc.toUpperCase(),
    qty,
    unitPriceUsd,
    fobUsd: qty * unitPriceUsd,
    freightEtb,
    insuranceEtb,
    otherEtb,
    dutyRate,
    exciseRate,
    surtaxRate,
    socialRate
  };

  taxItems.push(newItem);
  closeModal('modalAddCargo');
  recalculateTaxTable();
}

function deleteTaxItem(itemId) {
  if (taxItems.length <= 1) {
    alert('At least one cargo item must remain.');
    return;
  }
  taxItems = taxItems.filter(item => item.id !== itemId);
  recalculateTaxTable();
}

function renderTaxSpreadsheet(items, totals) {
  const tbody = document.getElementById('taxTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  items.forEach((item) => {
    const tr = document.createElement('tr');
    tr.className = 'border-b border-slate-100 hover:bg-slate-50';

    const rateSummary = `${Math.round((item.dutyRate ?? 0.35) * 100)}% / ${Math.round((item.exciseRate ?? 0.05) * 100)}% / ${Math.round((item.surtaxRate ?? 0.10) * 100)}% / ${Math.round((item.socialRate ?? 0.03) * 100)}%`;

    tr.innerHTML = `
      <td>
        <div class="font-bold text-slate-800">${item.description}</div>
        <div class="text-[10px] font-mono text-slate-400">${item.hsCode ? 'HS ' + item.hsCode + ' • ' : ''}${rateSummary}</div>
      </td>
      <td class="text-right tabular-nums">${item.qty.toLocaleString()}</td>
      <td class="text-right tabular-nums">$${item.unitPriceUsd.toFixed(2)}</td>
      <td class="text-right tabular-nums font-semibold">$${item.fobUsd.toLocaleString()}</td>
      <td class="text-right tabular-nums">${item.freightEtb.toLocaleString()}</td>
      <td class="text-right tabular-nums">${item.insuranceEtb.toFixed(2)}</td>
      <td class="text-right tabular-nums">${item.otherEtb.toLocaleString()}</td>
      <td class="text-right tabular-nums font-black bg-sky-50/70 text-sky-900">${item.dpvEtb.toLocaleString()}</td>
      <td class="text-right tabular-nums">${item.dutyEtb.toLocaleString()}</td>
      <td class="text-right tabular-nums">${item.exciseEtb.toLocaleString()}</td>
      <td class="text-right tabular-nums">${item.surtaxEtb.toLocaleString()}</td>
      <td class="text-right tabular-nums">${(item.socialEtb || 0).toLocaleString()}</td>
      <td class="text-right tabular-nums">${item.vatEtb.toLocaleString()}</td>
      <td class="text-right tabular-nums">${item.whtEtb.toLocaleString()}</td>
      <td class="text-right tabular-nums font-black bg-amber-50 text-amber-900">${item.totalTaxEtb.toLocaleString()} ETB</td>
      <td class="text-center">
        <button onclick="deleteTaxItem(${item.id})" class="text-rose-500 hover:text-rose-700 font-bold text-xs" title="Remove Cargo Row">✕</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  if (totals) {
    document.getElementById('taxGrandDpv').textContent = totals.totalDpvEtb.toLocaleString();
    document.getElementById('taxGrandDuty').textContent = totals.totalDutyEtb.toLocaleString();
    document.getElementById('taxGrandExcise').textContent = totals.totalExciseEtb.toLocaleString();
    document.getElementById('taxGrandSurtax').textContent = totals.totalSurtaxEtb.toLocaleString();
    if (document.getElementById('taxGrandSocial')) {
      document.getElementById('taxGrandSocial').textContent = (totals.totalSocialEtb || 0).toLocaleString();
    }
    document.getElementById('taxGrandVat').textContent = totals.totalVatEtb.toLocaleString();
    document.getElementById('taxGrandWht').textContent = totals.totalWhtEtb.toLocaleString();
    document.getElementById('taxGrandTotal').textContent = `${totals.grandTotalTaxEtb.toLocaleString()} ETB`;
  }
}

// -----------------------------------------------------------------------------
// 8. PRINT OFFICIAL STATEMENT / INVOICE MODAL
// -----------------------------------------------------------------------------
// Helper to convert number to words (English words matching Image 2)
function numberToWords(amount) {
  const num = Math.round(Math.abs(Number(amount) || 0));
  if (num === 0) return 'Zero birr';

  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function inWords(n) {
    if (n < 20) return a[n];
    if (n < 100) return b[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + a[n % 10] : '');
    if (n < 1000) return a[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' ' + inWords(n % 100) : '');
    if (n < 1000000) return inWords(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 !== 0 ? ' ' + inWords(n % 1000) : '');
    if (n < 1000000000) return inWords(Math.floor(n / 1000000)) + ' Million' + (n % 1000000 !== 0 ? ' ' + inWords(n % 1000000) : '');
    return n.toString();
  }

  const words = inWords(num);
  return (amount < 0 ? 'Minus ' : '') + words.trim() + ' birr';
}

function openPrintStatementModal() {
  const job = activeCockpitJob;
  if (!job) return;

  const today = new Date();
  const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  
  // Header Meta
  document.getElementById('stmtDate').textContent = dateStr;
  const cleanRef = (job.fileRefNumber || '').replace(/[^a-zA-Z0-9]/g, '');
  document.getElementById('stmtFileRef').textContent = cleanRef ? `PRF-${cleanRef}` : '—';
  
  // Client & Shipment Meta
  document.getElementById('stmtClientName').textContent = job.consignee?.name || job.customerName || '—';
  document.getElementById('stmtBl').textContent = job.blNumber || '—';
  document.getElementById('stmtContainer').textContent = job.containerNumber ? `${job.containerNumber}${job.containerType ? ` (${job.containerType})` : ''}` : '—';
  
  const tinEl = document.getElementById('stmtClientTin');
  if (tinEl) tinEl.textContent = job.consignee?.tin || '—';
  
  const portEl = document.getElementById('stmtPort');
  if (portEl) portEl.textContent = job.operationPort || '—';

  const phoneEl = document.getElementById('stmtClientPhone');
  if (phoneEl) phoneEl.textContent = job.consignee?.phone || '—';

  const freeDaysEl = document.getElementById('stmtFreeDays');
  if (freeDaysEl) freeDaysEl.textContent = job.freeDaysRemaining != null ? `${job.freeDaysRemaining} Days` : '—';

  const staffEl = document.getElementById('stmtStaffName');
  if (staffEl) staffEl.textContent = job.assignedStaff ? job.assignedStaff.split(' ')[0] : (currentStaffUser?.displayName || '—');

  // Table Body - Tabular Grid matching Image 2
  const tbody = document.getElementById('stmtReceiptTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  let totalExpenses = 0;
  let totalOperatingCash = 0;
  let serviceFee = 0;

  // 1. SECTION 1: OPERATIONAL EXPENSES & DISBURSEMENTS (Repair / Replace style in Image 2)
  const headerRow1 = document.createElement('tr');
  headerRow1.innerHTML = `<td colspan="8" class="receipt-section-header">Operational Disbursements & Port Freight (የተከፈሉ ወጪዎች)</td>`;
  tbody.appendChild(headerRow1);

  const expenses = job.expenses || [];
  if (expenses.length === 0) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="text-center">1</td>
      <td>Initial Port Terminal & Transit Processing Fee</td>
      <td class="text-center">Job</td>
      <td class="text-center">1</td>
      <td class="receipt-money-cell">0</td>
      <td class="text-center font-mono">00</td>
      <td class="receipt-money-cell">0</td>
      <td class="text-center font-mono">00</td>
    `;
    tbody.appendChild(tr);
  } else {
    expenses.forEach((exp, idx) => {
      const amt = Number(exp.amount) || 0;
      totalExpenses += amt;
      if ((exp.category || '').toLowerCase().includes('service')) serviceFee += amt;

      const unit = exp.category === 'Inland Transport' ? 'Trip' : exp.category === 'Port Terminal' ? 'Cont' : 'Job';
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="text-center font-bold">${idx + 1}</td>
        <td><span class="font-bold">${exp.category}:</span> ${exp.description} ${exp.paidTo ? '• ' + exp.paidTo : ''}</td>
        <td class="text-center">${unit}</td>
        <td class="text-center">1</td>
        <td class="receipt-money-cell">${amt.toLocaleString()}</td>
        <td class="text-center font-mono">00</td>
        <td class="receipt-money-cell font-bold">${amt.toLocaleString()}</td>
        <td class="text-center font-mono font-bold">00</td>
      `;
      tbody.appendChild(tr);
    });
  }

  // Disbursements Subtotal Row (Image 2 style)
  const expSubtotalRow = document.createElement('tr');
  expSubtotalRow.innerHTML = `
    <td colspan="6" class="text-right font-bold pr-2 bg-slate-50">Labour / Disbursements Cost (Subtotal)</td>
    <td class="receipt-money-cell font-bold text-slate-900 bg-slate-50">${totalExpenses.toLocaleString()}</td>
    <td class="text-center font-mono font-bold bg-slate-50">00</td>
  `;
  tbody.appendChild(expSubtotalRow);

  // 2. SECTION 2: CLIENT ADVANCE DEPOSITS & CPO GUARANTEES
  const headerRow2 = document.createElement('tr');
  headerRow2.innerHTML = `<td colspan="8" class="receipt-section-header">Client Deposits & Bank Guarantees (የተያዙ ማስያዣዎች)</td>`;
  tbody.appendChild(headerRow2);

  const deposits = job.deposits || [];
  let depCount = 0;
  deposits.forEach((dep) => {
    depCount++;
    const amt = Number(dep.amount) || 0;
    if (dep.category === 'OPERATIONAL_CASH') {
      totalOperatingCash += amt;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="text-center font-bold">${depCount}</td>
        <td><span class="font-bold">Client Operational Cash Advance:</span> ${dep.bank} (${dep.purpose || 'Freight Advance'})</td>
        <td class="text-center">Cash</td>
        <td class="text-center">1</td>
        <td class="receipt-money-cell">${amt.toLocaleString()}</td>
        <td class="text-center font-mono">00</td>
        <td class="receipt-money-cell font-bold text-emerald-800">${amt.toLocaleString()}</td>
        <td class="text-center font-mono font-bold text-emerald-800">00</td>
      `;
      tbody.appendChild(tr);
    } else {
      // Guarantee CPO
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="text-center font-bold">${depCount}</td>
        <td><span class="font-bold">Security CPO Guarantee:</span> ${dep.bank} • ${dep.purpose || 'Container Return Guarantee'} [${dep.status}]</td>
        <td class="text-center">CPO</td>
        <td class="text-center">1</td>
        <td class="receipt-money-cell">${amt.toLocaleString()}</td>
        <td class="text-center font-mono">00</td>
        <td class="receipt-money-cell font-bold text-amber-700">${dep.status === 'HELD' ? 'HELD' : 'RETURNED'}</td>
        <td class="text-center font-mono font-bold text-amber-700">-</td>
      `;
      tbody.appendChild(tr);
    }
  });

  if (depCount === 0) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="text-center">1</td>
      <td class="italic text-slate-500">No client advances or CPOs recorded</td>
      <td class="text-center">-</td>
      <td class="text-center">-</td>
      <td class="receipt-money-cell">0</td>
      <td class="text-center font-mono">00</td>
      <td class="receipt-money-cell">0</td>
      <td class="text-center font-mono">00</td>
    `;
    tbody.appendChild(tr);
  }

  // Advance Received Subtotal Row
  const cashSubtotalRow = document.createElement('tr');
  cashSubtotalRow.innerHTML = `
    <td colspan="6" class="text-right font-bold pr-2 bg-slate-50">Operational Advance Received (Subtotal)</td>
    <td class="receipt-money-cell font-bold text-emerald-800 bg-slate-50">${totalOperatingCash.toLocaleString()}</td>
    <td class="text-center font-mono font-bold text-emerald-800 bg-slate-50">00</td>
  `;
  tbody.appendChild(cashSubtotalRow);

  // 3. SUMMARY CALCULATION BLOCK (Exact Bottom Stack matching Image 2)
  const vatAmount = Math.round(serviceFee * 0.15);
  const grandTotal = totalExpenses;
  const netBalance = totalOperatingCash - grandTotal;

  const summaryRows = [
    { label: 'ድምር / Sub Total', val: totalExpenses, color: '' },
    { label: 'ተ.እ.ታ / VAT (15% on Agency Fee)', val: vatAmount, color: '' },
    { label: 'ጠቅላላ ወጪ / Grand Total', val: grandTotal, color: 'font-bold' },
    { label: 'የተከፈለ ጥሬ ገንዘብ / Fuel & Advance Received', val: totalOperatingCash, color: 'text-emerald-800 font-bold' },
    { label: netBalance < 0 ? 'የተጣራ ክፍያ / Net Balance Due Nohada' : 'የተጣራ ክፍያ / Refund Due Client', val: Math.abs(netBalance), color: netBalance < 0 ? 'text-rose-700 font-black' : 'text-emerald-700 font-black' }
  ];

  summaryRows.forEach(sr => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td colspan="6" class="text-right font-bold pr-3 ${sr.color}">${sr.label}</td>
      <td class="receipt-money-cell ${sr.color}">${sr.val.toLocaleString()}</td>
      <td class="text-center font-mono font-bold ${sr.color}">00</td>
    `;
    tbody.appendChild(tr);
  });

  // Amount In Words
  const wordsEl = document.getElementById('stmtAmountWords');
  if (wordsEl) {
    wordsEl.textContent = numberToWords(netBalance !== 0 ? netBalance : grandTotal);
  }

  document.getElementById('modalPrintStatement').classList.remove('hidden');
}

function openPrintStatementForJob(jobId) {
  loadJobCockpit(jobId).then(() => {
    openPrintStatementModal();
  });
}

// -----------------------------------------------------------------------------
// 9. RESPONSIVE MOBILE SIDEBAR & VIEW SWITCHING
// -----------------------------------------------------------------------------
function toggleSidebar() {
  if (window.innerWidth >= 1024) {
    document.body.classList.toggle('sidebar-desktop-collapsed');
  } else {
    const sidebar = document.getElementById('appSidebar');
    const isClosed = sidebar ? sidebar.classList.contains('-translate-x-full') : true;
    toggleMobileSidebar(isClosed);
  }
}

function toggleMobileSidebar(open) {
  const sidebar = document.getElementById('appSidebar');
  const backdrop = document.getElementById('mobileSidebarBackdrop');
  if (!sidebar) return;

  if (open) {
    sidebar.classList.remove('-translate-x-full');
    sidebar.classList.add('translate-x-0');
    if (backdrop) backdrop.classList.remove('hidden');
  } else {
    sidebar.classList.add('-translate-x-full');
    sidebar.classList.remove('translate-x-0');
    if (backdrop) backdrop.classList.add('hidden');
  }
}

function switchView(viewName) {
  // Auto-close mobile drawer on small devices
  if (window.innerWidth < 1024) {
    toggleMobileSidebar(false);
  }

  // Hide all views & deactivate all sidebar nav items
  document.querySelectorAll('[id^="view-"]').forEach(el => el.classList.add('hidden'));
  document.querySelectorAll('.sidebar-nav-item').forEach(nav => nav.classList.remove('active'));

  // Activate selected view
  const targetView = document.getElementById(`view-${viewName}`);
  if (targetView) targetView.classList.remove('hidden');

  const targetNav = document.getElementById(`nav-${viewName}`);
  if (targetNav) targetNav.classList.add('active');

  const breadcrumb = document.getElementById('breadcrumbCurrent');
  if (viewName === 'dashboard') {
    breadcrumb.textContent = 'Dashboard';
  } else if (viewName === 'my-portal') {
    breadcrumb.textContent = 'My Portal — Attendance, Leave & Payslips';
    loadMyPortalView();
  } else if (viewName === 'rec-overview') {
    breadcrumb.textContent = 'Reception Overview & Analytics';
    loadReceptionView();
  } else if (viewName === 'rec-new') {
    breadcrumb.textContent = 'New Reception Client Order Entry';
    loadNewReceptionForm();
  } else if (viewName === 'rec-files') {
    breadcrumb.textContent = 'Reception Entry Files Registry & 10 Docs';
    loadReceptionView();
  } else if (viewName === 'jobs') {
    breadcrumb.textContent = 'Job Files Registry (Blue Jackets)';
    loadJobsTable();
  } else if (viewName === 'shipment') {
    breadcrumb.textContent = 'Shipment, Cargo & Container Details';
    loadShipmentView();
  } else if (viewName === 'dj') {
    breadcrumb.textContent = 'Djibouti Port & Loading Cost Sheet (ONLY DJ)';
    loadDjSheet();
  } else if (viewName === 'tax') {
    breadcrumb.textContent = 'Customs Duty & Tax Estimator (TAX.xlsx)';
    loadTaxView();
  } else if (viewName === 'finance-overview') {
    breadcrumb.textContent = 'Finance & Treasury Overview';
    loadFinanceOverview();
  } else if (viewName === 'finance-desk') {
    breadcrumb.textContent = 'File Ref No. Finance Desk';
    loadFinDeskJobs();
  } else if (viewName === 'pettycash') {
    breadcrumb.textContent = 'Module 2: Office Petty Cash (GEBI / WOCHI)';
    loadPettyCash();
  } else if (viewName === 'cpo') {
    breadcrumb.textContent = 'Multi-Bank CPO Guarantees Registry';
    loadCpoTable();
  } else if (viewName === 'clients') {
    breadcrumb.textContent = 'Client Account Balances (Running Ledger)';
    loadClientsSummary();
  } else if (viewName === 'invoices') {
    breadcrumb.textContent = 'Module 4: Client Invoices & Service Charge';
    loadInvoicesView();
  } else if (viewName === 'transport-overview') {
    breadcrumb.textContent = 'Inland Transport — Overview & 30-Day Alerts';
    loadTransportOverview();
  } else if (viewName === 'transport') {
    breadcrumb.textContent = 'Module 3: Inland Transport & Fleet';
    loadTransportDispatches();
  } else if (viewName === 'newtransport') {
    breadcrumb.textContent = 'Module 3: New Transport Dispatch & Receiving Form';
    resetNewTransportForm();
    ensureTransportJobsLoaded(false);
  } else if (viewName === 'roles') {
    breadcrumb.textContent = 'Custom Roles & Permissions Management';
    loadRolesView();
  } else if (viewName === 'reminders') {
    breadcrumb.textContent = 'Bills & Payment Reminders';
    loadRemindersData(true);
  } else if (viewName === 'chat') {
    breadcrumb.textContent = 'Inter-Office Internal Staff Messenger';
    loadChatView();
  } else if (viewName.startsWith('hr-')) {
    const hrTitles = {
      'hr-overview': 'HR — Overview & Workforce Summary',
      'hr-employees': 'HR — Employees Directory (Salaried & Commission)',
      'hr-contracts': 'HR — Employment Contracts',
      'hr-grades': 'HR — Grade & Level Structure',
      'hr-allowances': 'HR — Allowance Types',
      'hr-departments': 'HR — Departments',
      'hr-roles': 'HR — Roles & Permissions',
      'hr-attendance': 'HR — Attendance Management',
      'hr-overtime': 'HR — Overtime (OT) Tracking',
      'hr-absences': 'HR — Absence Tracking',
      'hr-leave': 'HR — Leave Management',
      'hr-payroll-batch': 'HR — Payroll (Monthly Batch)',
      'hr-payroll-individual': 'HR — Payroll (Individual & Container Commissions)',
      'hr-advances': 'HR — Staff Salary Advances',
      'hr-bonuses': 'HR — Bonuses',
      'hr-commissions': 'HR — Collection Commissions',
      'hr-loans': 'HR — Staff Loans',
      'hr-promotions': 'HR — Promotions & Demotions',
      'hr-disciplinary': 'HR — Disciplinary & Documents',
      'hr-resignations': 'HR — Resignations & Offboarding',
      'hr-severance': 'HR — Severance Pay',
      'hr-manpower': 'HR — Manpower Requisitions',
      'hr-recruitment': 'HR — Recruitment & Applicants'
    };
    breadcrumb.textContent = hrTitles[viewName] || 'Human Resources';
    if (viewName === 'hr-roles') loadHrRolesView();
    else loadHrData();
  } else if (viewName === 'reports') {
    breadcrumb.textContent = 'Module 5: Reports, Export & Import';
    loadReportsView();
  } else if (viewName === 'tax') {
    breadcrumb.textContent = 'Customs Duty & Tax Estimator (TAX.xlsx)';
  } else if (viewName === 'cockpit') {
    breadcrumb.textContent = activeCockpitJob ? `File Cockpit (${activeCockpitJob.fileRefNumber})` : 'File Cockpit';
    ensureCockpitLoaded();
  } else if (viewName === 'newjob') {
    breadcrumb.textContent = 'Open New Blue File Jacket';
    resetNewJobForm();
  }

  refreshIcons();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  const mainScroll = document.querySelector('div.flex-1.overflow-y-auto');
  if (mainScroll) mainScroll.scrollTo({ top: 0, behavior: 'smooth' });
}

// -----------------------------------------------------------------------------
// LIVE 4-CURRENCY DAILY FX ENGINE + FINANCE OVERVIEW
// -----------------------------------------------------------------------------
window.cachedFxRates = null;

async function loadFxRates(force = false) {
  try {
    const res = await fetch(force ? '/api/fx/refresh' : '/api/fx/rates', { method: force ? 'POST' : 'GET' });
    if (!res.ok) return null;
    const data = await res.json();
    window.cachedFxRates = data;
    renderFxWidget(data);
    return data;
  } catch (err) {
    console.warn('FX fetch error:', err);
    return null;
  }
}

function renderFxWidget(fx) {
  const r = fx && (fx.ratesToEtb || fx.rates);
  if (!r) return;
  if (document.getElementById('fxRateUSD')) document.getElementById('fxRateUSD').textContent = `${Number(r.USD || 0).toFixed(4)} ETB`;
  if (document.getElementById('fxRateDJF')) document.getElementById('fxRateDJF').textContent = `${Number(r.DJF || 0).toFixed(4)} ETB`;
  if (document.getElementById('fxRateCNY')) document.getElementById('fxRateCNY').textContent = `${Number(r.CNY || 0).toFixed(4)} ETB`;
  if (document.getElementById('fxMetaText')) {
    document.getElementById('fxMetaText').textContent = `Source: ${fx.source || 'daily-api'} · Date: ${fx.date || fx.dateKey || 'Today'} · Auto-filled into Expense & Job Forms`;
  }
}

async function refreshLiveFxRates() {
  const meta = document.getElementById('fxMetaText');
  if (meta) meta.textContent = 'Refreshing live daily rates from API...';
  await loadFxRates(true);
}

let cachedFinDeskJobs = [];
let selectedFinDeskJobId = '';
let selectedFinDeskLabel = '';

async function loadFinanceOverview() {
  try {
    const monthEl = document.getElementById('finOvMonthInput');
    if (monthEl && !monthEl.value) monthEl.value = new Date().toISOString().slice(0, 7);
    const monthParam = monthEl?.value ? `?month=${encodeURIComponent(monthEl.value)}` : '';
    const res = await fetch(`/api/finance/overview${monthParam}`);
    if (!res.ok) throw new Error('Failed to load finance overview');
    const d = await res.json();
    const fmt = (v) => `${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
    if (document.getElementById('finOvDeposits')) document.getElementById('finOvDeposits').textContent = fmt(d.totalClientDeposits ?? d.totalOperatingCash);
    if (document.getElementById('finOvExpenses')) document.getElementById('finOvExpenses').textContent = fmt(d.totalJobExpenses);
    if (document.getElementById('finOvPettyBalance')) document.getElementById('finOvPettyBalance').textContent = fmt(d.pettyCashBalance);
    if (document.getElementById('finOvHrPayroll')) document.getElementById('finOvHrPayroll').textContent = fmt(d.payrollGrossCost ?? d.totalHrPayrollPaid);
    if (document.getElementById('finOvCpoHeld')) document.getElementById('finOvCpoHeld').textContent = fmt(d.totalCpoHeld);
    if (document.getElementById('finOvOutstanding')) document.getElementById('finOvOutstanding').textContent = fmt(d.totalClientOutstanding ?? d.totalClientReceivables);
    if (document.getElementById('finOvServiceRev')) document.getElementById('finOvServiceRev').textContent = fmt(d.totalServiceRevenue);
    if (document.getElementById('finOvNetProfitCard')) document.getElementById('finOvNetProfitCard').textContent = fmt(d.netProfit);

    // Monthly P&L Statement
    if (document.getElementById('finPnlRevenue')) document.getElementById('finPnlRevenue').textContent = fmt(d.totalServiceRevenue);
    if (document.getElementById('finPnlGebi')) document.getElementById('finPnlGebi').textContent = fmt(d.totalGebi);
    if (document.getElementById('finPnlWochi')) document.getElementById('finPnlWochi').textContent = `- ${fmt(d.totalWochi)}`;
    if (document.getElementById('finPnlEmpPen')) document.getElementById('finPnlEmpPen').textContent = `- ${fmt(d.payrollEmployerPension)}`;
    if (document.getElementById('finPnlNet')) document.getElementById('finPnlNet').textContent = fmt(d.netProfit);

    const catBody = document.getElementById('finOvExpCatBody');
    if (catBody) {
      const cats = d.expenseByCategory || [];
      catBody.innerHTML = cats.length === 0
        ? `<tr><td colspan="2" class="py-6 text-center text-slate-400">No expenses recorded for ${d.month || 'this month'}.</td></tr>`
        : cats.map(c => `<tr class="hover:bg-slate-50"><td class="py-2 px-3 font-semibold text-slate-800">${c.category}</td><td class="py-2 px-3 text-right font-bold text-rose-700 tabular-nums">${fmt(c.amount)}</td></tr>`).join('');
    }

    if (d.fxRates) {
      window.cachedFxRates = d.fxRates;
      renderFxWidget(d.fxRates);
    } else {
      loadFxRates(false);
    }

    await loadFinDeskJobs();
  } catch (err) {
    console.error('Error loading Finance Overview:', err);
  }
}

async function loadFinDeskJobs() {
  try {
    const res = await fetch('/api/jobs');
    if (!res.ok) return;
    cachedFinDeskJobs = await res.json();
    const preferred = selectedFinDeskJobId || activeCockpitJob?.id || cachedFinDeskJobs[0]?.id || '';
    if (preferred && cachedFinDeskJobs.some(j => j.id === preferred)) {
      await selectFinJobRef(preferred, false);
    }
    filterFinRefDropdown(true);
  } catch (e) { /* ignore */ }
}

function openFinRefDropdown(forceAll = true) {
  const dd = document.getElementById('finRefDropdown');
  const inp = document.getElementById('finRefSearchInput');
  if (!dd) return;
  if (forceAll && inp && inp.value === selectedFinDeskLabel) inp.select();
  filterFinRefDropdown(forceAll);
  dd.classList.remove('hidden');
}

function toggleFinRefDropdown() {
  const dd = document.getElementById('finRefDropdown');
  if (!dd) return;
  if (dd.classList.contains('hidden')) {
    openFinRefDropdown(true);
    document.getElementById('finRefSearchInput')?.focus();
  } else {
    dd.classList.add('hidden');
  }
}

function filterFinRefDropdown(forceAll = false) {
  const dd = document.getElementById('finRefDropdown');
  const inp = document.getElementById('finRefSearchInput');
  if (!dd) return;
  const raw = (inp?.value || '').trim();
  const q = (forceAll || raw === selectedFinDeskLabel) ? '' : raw.toLowerCase();
  const list = cachedFinDeskJobs.filter(j => {
    if (!q) return true;
    return (j.fileRefNumber || '').toLowerCase().includes(q)
      || (j.consignee?.name || j.customerName || '').toLowerCase().includes(q)
      || (j.consignee?.tin || '').toLowerCase().includes(q)
      || (j.blNumber || '').toLowerCase().includes(q);
  });
  dd.innerHTML = list.length === 0
    ? `<div class="px-3 py-3 text-xs text-slate-400 italic">No matching File Ref No.</div>`
    : list.slice(0, 40).map(j => `
      <button type="button" onclick="selectFinJobRef('${j.id}', true)" class="w-full text-left px-3 py-2 hover:bg-sky-50 flex items-center justify-between gap-2 cursor-pointer ${j.id === selectedFinDeskJobId ? 'bg-sky-50 border-l-4 border-[#0284c7]' : ''}">
        <div>
          <div class="font-bold text-xs text-[#0284c7]">${escapeHtml(j.fileRefNumber)} <span class="text-slate-800">— ${escapeHtml(j.consignee?.name || j.customerName || 'N/A')}</span></div>
          <div class="text-[10px] text-slate-400">TIN: ${escapeHtml(j.consignee?.tin || '—')} · Port: ${escapeHtml(j.operationPort || 'MOJ')}</div>
        </div>
      </button>
    `).join('');
  if (!forceAll) dd.classList.remove('hidden');
}

function computeJobFinancials(job) {
  const depositsList = job?.deposits || [];
  const expensesList = job?.expenses || [];

  const totalDeposits = depositsList.reduce((s, d) => s + (Number(d.amount) || 0), 0);
  const operatingCash = depositsList
    .filter(d => d.category === 'OPERATIONAL_CASH')
    .reduce((s, d) => s + (Number(d.amount) || 0), 0);
  const cpos = depositsList.filter(d => d.category === 'GUARANTEE_CPO');
  const heldCpos = cpos.filter(d => d.status !== 'RETURNED');
  const returnedCpos = cpos.filter(d => d.status === 'RETURNED');
  const heldCpoTotal = heldCpos.reduce((s, d) => s + (Number(d.amount) || 0), 0);

  const expSum = expensesList.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const serviceCharge = Number(job?.billing?.serviceChargeEtb || 0);
  const officeCharge = Number(job?.billing?.officeChargeEtb || 0);
  const totalDisbursed = expSum + serviceCharge + officeCharge;
  const netBalance = totalDeposits - totalDisbursed;

  let customsTax = Number(job?.declaration?.taxBreakdown?.totalTaxPaid || job?.declaration?.customsTaxTotal || 0);
  if (!customsTax) {
    customsTax = expensesList
      .filter(e => (e.category || '').toLowerCase().includes('customs'))
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
  }

  return {
    depositsList,
    expensesList,
    totalDeposits,
    operatingCash,
    cpos,
    heldCpoTotal,
    heldCpoCount: heldCpos.length,
    returnedCpoCount: returnedCpos.length,
    expSum,
    serviceCharge,
    officeCharge,
    totalDisbursed,
    netBalance,
    customsTax
  };
}

async function refreshActiveFinanceViews(jobId) {
  const finVisible = !document.getElementById('view-finance-desk')?.classList.contains('hidden');
  const cockpitVisible = !document.getElementById('view-cockpit')?.classList.contains('hidden');
  if (jobId) {
    if (finVisible) await selectFinJobRef(jobId, true);
    else if (cockpitVisible) await loadJobCockpit(jobId);
  }
  await loadDashboardData();
  if (!document.getElementById('view-cpo')?.classList.contains('hidden')) await loadCpoTable();
  if (!document.getElementById('view-clients')?.classList.contains('hidden')) await loadClientsSummary();
  if (!document.getElementById('view-invoices')?.classList.contains('hidden')) await loadInvoicesView();
}

async function selectFinJobRef(jobId, closeDd = true) {
  selectedFinDeskJobId = jobId;
  const hidden = document.getElementById('finJobRefSelect');
  const inp = document.getElementById('finRefSearchInput');
  const dd = document.getElementById('finRefDropdown');
  if (hidden) hidden.value = jobId || '';
  if (closeDd && dd) dd.classList.add('hidden');
  if (!jobId) return;

  try {
    const res = await fetch(`/api/jobs/${jobId}`);
    if (!res.ok) return;
    const job = await res.json();
    activeCockpitJob = job;
    selectedFinDeskLabel = `${job.fileRefNumber} — ${job.consignee?.name || job.customerName || 'N/A'}`;
    if (inp) inp.value = selectedFinDeskLabel;

    const fmt = (v) => `${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
    const f = computeJobFinancials(job);

    const bar = document.getElementById('finSelectedJobBar');
    if (bar) {
      bar.innerHTML = `Active File: <strong class="text-[#0284c7]">${escapeHtml(job.fileRefNumber)}</strong> · Consignee: <strong>${escapeHtml(job.consignee?.name || 'N/A')}</strong> · B/L: ${escapeHtml(job.blNumber || 'PENDING')} · Port: ${escapeHtml(job.operationPort || 'MOJ')}`;
    }

    // 4 Matching KPI Summary Cards (100% Parity with Cockpit)
    if (document.getElementById('finDeskCash')) document.getElementById('finDeskCash').textContent = fmt(f.totalDeposits);
    if (document.getElementById('finDeskCashSub')) document.getElementById('finDeskCashSub').textContent = `Op. Cash: ${f.operatingCash.toLocaleString('en-US')} · CPO: ${f.cpos.reduce((s, d) => s + (Number(d.amount) || 0), 0).toLocaleString('en-US')} ETB`;
    if (document.getElementById('finDeskExp')) document.getElementById('finDeskExp').textContent = fmt(f.totalDisbursed);
    if (document.getElementById('finDeskExpSub')) document.getElementById('finDeskExpSub').textContent = `Exp: ${f.expSum.toLocaleString('en-US')} · Fees: ${(f.serviceCharge + f.officeCharge).toLocaleString('en-US')} ETB`;
    if (document.getElementById('finDeskBal')) document.getElementById('finDeskBal').textContent = `${f.netBalance > 0 ? '+' : ''}${fmt(f.netBalance)}`;
    if (document.getElementById('finDeskCpo')) document.getElementById('finDeskCpo').textContent = fmt(f.heldCpoTotal);
    if (document.getElementById('finDeskCpoSub')) document.getElementById('finDeskCpoSub').textContent = `${f.heldCpoCount} Held · ${f.returnedCpoCount} Returned`;

    const balStatusEl = document.getElementById('finDeskBalStatus');
    const balCardEl = document.getElementById('finDeskBalCard');
    const balHintEl = document.getElementById('finDeskBalHint');
    if (f.netBalance < 0) {
      if (balStatusEl) { balStatusEl.textContent = 'CLIENT OWES NOHADA'; balStatusEl.className = 'badge-pill badge-due text-[10px]'; }
      if (balCardEl) balCardEl.className = 'bg-white border-2 border-red-300 rounded-xl p-5 shadow-2xs flex flex-col justify-between gap-1.5 bg-red-50/40';
      if (balHintEl) balHintEl.textContent = `Client must settle ${Math.abs(f.netBalance).toLocaleString()} ETB to close file`;
    } else if (f.netBalance > 0) {
      if (balStatusEl) { balStatusEl.textContent = 'REFUNDABLE TO CLIENT'; balStatusEl.className = 'badge-pill badge-credit text-[10px]'; }
      if (balCardEl) balCardEl.className = 'bg-white border-2 border-sky-300 rounded-xl p-5 shadow-2xs flex flex-col justify-between gap-1.5 bg-sky-50/40';
      if (balHintEl) balHintEl.textContent = `Client has ${f.netBalance.toLocaleString()} ETB credit balance`;
    } else {
      if (balStatusEl) { balStatusEl.textContent = 'SETTLED'; balStatusEl.className = 'badge-pill badge-paid text-[10px]'; }
      if (balCardEl) balCardEl.className = 'bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex flex-col justify-between gap-1.5';
      if (balHintEl) balHintEl.textContent = 'All balances reconciled';
    }

    // Bottom Summary Strip (Customs Tax, Service Charge, Office Charge)
    if (document.getElementById('finDeskCustomsTax')) document.getElementById('finDeskCustomsTax').textContent = fmt(f.customsTax);
    if (document.getElementById('finDeskServiceCharge')) document.getElementById('finDeskServiceCharge').textContent = fmt(f.serviceCharge);
    if (document.getElementById('finDeskOfficeCharge')) document.getElementById('finDeskOfficeCharge').textContent = fmt(f.officeCharge);

    // 1. Full 8-Column Deposits & CPO Table (Identical to Cockpit)
    const depBody = document.getElementById('finDeskDepositsBody');
    if (depBody) {
      depBody.innerHTML = f.depositsList.length === 0
        ? `<tr><td colspan="8" class="py-6 text-center text-slate-400 italic">No deposit or CPO records for this file.</td></tr>`
        : f.depositsList.map(dep => {
          const isHeld = dep.status === 'HELD';
          const statusBadge = isHeld
            ? '<span class="badge-pill badge-held">🟡 HELD AT BANK</span>'
            : (dep.category === 'GUARANTEE_CPO'
              ? '<span class="badge-pill badge-paid">🟢 RETURNED TO CLIENT</span>'
              : '<span class="badge-pill badge-paid">ACTIVE</span>');
          const actionBtn = isHeld && dep.category === 'GUARANTEE_CPO'
            ? `<button type="button" onclick="openReturnCpoModalByCpoId('${dep.id}')" class="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-2.5 py-1 rounded shadow-xs inline-flex items-center gap-1 cursor-pointer">
                <i data-lucide="corner-up-left" class="w-3 h-3"></i>
                <span>Return CPO</span>
              </button>`
            : `<span class="text-[11px] text-slate-400 font-semibold">Settled</span>`;
          const returnDetails = dep.returnedTo
            ? `<div class="text-[11px] text-emerald-800 font-bold">To: ${escapeHtml(dep.returnedTo)}</div>
               <div class="text-[10px] text-slate-500">Date: ${escapeHtml(dep.returnDate || '')}</div>`
            : `<span class="text-[11px] text-slate-400 italic">${dep.category === 'GUARANTEE_CPO' ? 'Held in Vault' : '—'}</span>`;
          const depAttachBtn = dep.attachment?.dataUrl
            ? `<button type="button" onclick="openViewAttachmentModal('deposit', '${dep.id}')" class="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-2 py-0.5 rounded transition cursor-pointer">
                 <i data-lucide="image" class="w-3 h-3"></i>
                 <span>View Receipt</span>
               </button>`
            : '';

          return `
            <tr class="hover:bg-slate-50">
              <td class="py-2.5 px-3 font-semibold text-slate-700 text-xs whitespace-nowrap">${escapeHtml(dep.date || '—')}</td>
              <td class="py-2.5 px-3"><span class="font-bold text-xs ${dep.category === 'GUARANTEE_CPO' ? 'text-amber-800' : 'text-sky-800'}">${escapeHtml(dep.type || (dep.category === 'GUARANTEE_CPO' ? 'CPO' : 'CASH'))}</span></td>
              <td class="py-2.5 px-3">
                <span class="bg-slate-100 text-slate-800 px-2 py-0.5 rounded text-xs font-semibold">${escapeHtml(dep.bank || 'Bank')}</span>
                <div class="text-[10px] font-semibold text-sky-700 mt-0.5">${escapeHtml(dep.depositedBy || 'By Nohada')}</div>
              </td>
              <td class="py-2.5 px-3 text-right font-black text-slate-900 text-xs tabular-nums whitespace-nowrap">${fmt(dep.amount)}</td>
              <td class="py-2.5 px-3">
                <div class="text-xs text-slate-600">${escapeHtml(dep.purpose || '—')}</div>
                ${depAttachBtn}
              </td>
              <td class="py-2.5 px-3 whitespace-nowrap">${statusBadge}</td>
              <td class="py-2.5 px-3">${returnDetails}</td>
              <td class="py-2.5 px-3 text-center whitespace-nowrap">${actionBtn}</td>
            </tr>
          `;
        }).join('');
    }

    // 2. Full 7-Column Disbursed Job Expenses Table (+ Service / Office Charge rows)
    const expBody = document.getElementById('finDeskExpensesBody');
    if (expBody) {
      const rows = f.expensesList.map(e => {
        const cur = e.currency || 'ETB';
        const fxInfo = cur !== 'ETB'
          ? `<div class="text-[11px] font-bold text-indigo-700">${Number(e.originalAmount || 0).toLocaleString()} ${escapeHtml(cur)}</div>
             <div class="text-[10px] text-slate-400">Rate: ${Number(e.exchangeRate || 1)}</div>`
          : `<span class="text-[11px] text-slate-400">ETB</span>`;
        const attachBtn = e.attachment?.dataUrl
          ? `<button type="button" onclick="openViewAttachmentModal('expense', '${e.id}')" class="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-2 py-0.5 rounded transition cursor-pointer">
               <i data-lucide="image" class="w-3 h-3"></i>
               <span>View Receipt</span>
             </button>`
          : '';
        return `
          <tr class="hover:bg-slate-50">
            <td class="py-2.5 px-3 font-semibold text-slate-700 whitespace-nowrap">${escapeHtml(e.date || '—')}</td>
            <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-[10px] font-bold">${escapeHtml(e.category || 'Expense')}</span></td>
            <td class="py-2.5 px-3">
              <div class="text-xs text-slate-700">${escapeHtml(e.description || '—')}</div>
              ${attachBtn}
            </td>
            <td class="py-2.5 px-3 font-mono text-[11px] text-slate-600">${escapeHtml(e.containerRef || '—')}</td>
            <td class="py-2.5 px-3">
              <div class="text-xs font-semibold text-slate-700">${escapeHtml(e.paidTo || '—')}</div>
              ${e.receiptNo ? `<div class="text-[10px] font-mono text-slate-400">${escapeHtml(e.receiptNo)}</div>` : ''}
            </td>
            <td class="py-2.5 px-3">${fxInfo}</td>
            <td class="py-2.5 px-3 text-right font-bold text-rose-700 tabular-nums whitespace-nowrap">${fmt(e.amount)}</td>
          </tr>
        `;
      });

      if (f.serviceCharge > 0) {
        rows.push(`
          <tr class="bg-sky-50/40">
            <td class="py-2 px-3 text-slate-500">${escapeHtml(job.billing?.invoiceDate || '—')}</td>
            <td class="py-2 px-3"><span class="px-2 py-0.5 rounded bg-sky-100 text-[#0284c7] text-[10px] font-bold">Service Charge</span></td>
            <td class="py-2 px-3 font-semibold text-slate-700">Nohada Agency Service Charge (S. Charge)</td>
            <td class="py-2 px-3 text-slate-400">—</td>
            <td class="py-2 px-3 text-slate-500 font-mono text-[10px]">${escapeHtml(job.billing?.invoiceNo || 'Invoice')}</td>
            <td class="py-2 px-3 text-slate-400 text-[11px]">ETB</td>
            <td class="py-2 px-3 text-right font-bold text-rose-700 tabular-nums whitespace-nowrap">${fmt(f.serviceCharge)}</td>
          </tr>
        `);
      }
      if (f.officeCharge > 0) {
        rows.push(`
          <tr class="bg-sky-50/40">
            <td class="py-2 px-3 text-slate-500">${escapeHtml(job.billing?.invoiceDate || '—')}</td>
            <td class="py-2 px-3"><span class="px-2 py-0.5 rounded bg-sky-100 text-[#0284c7] text-[10px] font-bold">Office Charge</span></td>
            <td class="py-2 px-3 font-semibold text-slate-700">Office Documentation &amp; Processing Charge</td>
            <td class="py-2 px-3 text-slate-400">—</td>
            <td class="py-2 px-3 text-slate-500 font-mono text-[10px]">${escapeHtml(job.billing?.invoiceNo || 'Invoice')}</td>
            <td class="py-2 px-3 text-slate-400 text-[11px]">ETB</td>
            <td class="py-2 px-3 text-right font-bold text-rose-700 tabular-nums whitespace-nowrap">${fmt(f.officeCharge)}</td>
          </tr>
        `);
      }

      expBody.innerHTML = rows.length === 0
        ? `<tr><td colspan="7" class="py-6 text-center text-slate-400 italic">No job expenses recorded for this file.</td></tr>`
        : rows.join('');
    }

    refreshIcons();
  } catch (err) {
    console.error('Error loading selected fin job:', err);
  }
}

document.addEventListener('click', (e) => {
  const wrap = document.getElementById('finRefComboboxWrap');
  const dd = document.getElementById('finRefDropdown');
  if (wrap && dd && !wrap.contains(e.target)) dd.classList.add('hidden');
});

async function finDeskAction(action) {
  const jobId = document.getElementById('finJobRefSelect')?.value || activeCockpitJob?.id;
  if (!jobId) return alert('Please select a File Ref No. first.');
  if (!activeCockpitJob || activeCockpitJob.id !== jobId) {
    await selectFinJobRef(jobId, true);
  }
  if (action === 'deposit') openDepositModal();
  else if (action === 'expense') openExpenseModal();
  else if (action === 'tax') openEditAssessmentModal();
  else if (action === 'billing') {
    if (typeof openJobBillingModal === 'function') openJobBillingModal(jobId);
  } else if (action === 'print') {
    openPrintStatementModal();
  }
}

// Preload daily FX rates on boot
loadFxRates(false);

// -----------------------------------------------------------------------------
// MODULE 6: HR — 9 DEDICATED PAGES (SALARIED + PER-CONTAINER COMMISSION)
// -----------------------------------------------------------------------------
let cachedHrData = {
  overview: {}, employees: [], contracts: [], grades: [], allowances: [],
  attendance: [], leaveRequests: [], payrollRuns: [], individualPayouts: []
};

async function loadHrData() {
  try {
    const res = await fetch('/api/hr/data');
    if (!res.ok) throw new Error('Failed to load HR data');
    cachedHrData = await res.json();
    renderAllHrPages();
  } catch (err) {
    console.error('Error loading HR:', err);
  }
}

function renderAllHrPages() {
  const o = cachedHrData.overview || {};
  const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // 1. HR Overview (Unified #0284c7 KPIs + Workforce Mix + Dept Cost + Expiring Contracts)
  if (document.getElementById('hrKpiEmployees')) document.getElementById('hrKpiEmployees').textContent = o.activeEmployees || 0;
  if (document.getElementById('hrKpiStaffBreakdown')) document.getElementById('hrKpiStaffBreakdown').textContent = `${o.totalEmployees || 0} registered · ${o.salariedEmployees || 0} salaried · ${o.commissionEmployees || 0} comm.`;
  if (document.getElementById('hrKpiTodayAtt')) document.getElementById('hrKpiTodayAtt').textContent = `${o.presentToday || 0} Present`;
  if (document.getElementById('hrKpiTodayAttSub')) document.getElementById('hrKpiTodayAttSub').textContent = `${o.lateToday || 0} late · ${o.absentToday || 0} absent · ${o.onLeaveToday || 0} leave`;
  if (document.getElementById('hrKpiPendingLeave')) document.getElementById('hrKpiPendingLeave').textContent = `${o.pendingLeaves || 0} Leave`;
  if (document.getElementById('hrKpiContractsSub')) document.getElementById('hrKpiContractsSub').textContent = `${o.activeContracts || 0} active · ${o.expiringContractsCount || 0} expiring ≤30d`;
  if (document.getElementById('hrKpiMonthlyPayroll')) document.getElementById('hrKpiMonthlyPayroll').textContent = `${fmt(o.totalMonthlyPayroll || 0)} ETB`;
  if (document.getElementById('hrKpiDeptCountSub')) document.getElementById('hrKpiDeptCountSub').textContent = `+ ${fmt(o.employerPensionTotal || 0)} ETB (11% Pension)`;

  const mixEl = document.getElementById('hrOvWorkforceMix');
  if (mixEl) {
    const m = o.workforceMix || {};
    mixEl.innerHTML = `
      <span class="font-bold text-slate-700 uppercase text-[11px] tracking-wider">Workforce Mix:</span>
      <div class="flex flex-wrap items-center gap-2">
        <span class="px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-[#0284c7] font-bold">Permanent: ${m.permanent || 0}</span>
        <span class="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-bold">Contract: ${m.contract || 0}</span>
        <span class="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-bold">Daily: ${m.daily || 0}</span>
        <span class="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-bold">Commission: ${m.commission || 0}</span>
        <span class="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 font-semibold">Male: ${m.male || 0} · Female: ${m.female || 0}</span>
      </div>`;
  }

  const ovDeptBody = document.getElementById('hrOvDeptBody');
  if (ovDeptBody) {
    const depts = o.departmentBreakdown || cachedHrData.departments || [];
    ovDeptBody.innerHTML = depts.length === 0
      ? `<tr><td colspan="4" class="py-6 text-center text-slate-400">No departments configured.</td></tr>`
      : depts.map(d => `<tr class="hover:bg-slate-50">
          <td class="font-bold text-slate-800">${escapeHtml(d.name)}</td>
          <td class="text-slate-600">${escapeHtml(d.headName || '—')}</td>
          <td class="text-center"><button type="button" onclick="filterEmployeesByDept('${escapeHtml(d.name)}')" class="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-[#0284c7] font-bold text-[11px] cursor-pointer hover:bg-sky-100">${d.employeeCount ?? 0}</button></td>
          <td class="text-right font-bold tabular-nums text-slate-800">${fmt(d.monthlyPayrollCost || 0)}</td>
        </tr>`).join('');
  }
  const ovExpBody = document.getElementById('hrOvExpiringBody');
  if (ovExpBody) {
    const expList = o.expiringContracts || [];
    ovExpBody.innerHTML = expList.length === 0
      ? `<tr><td colspan="5" class="py-6 text-center text-slate-400">No contracts expiring within the next 30 days.</td></tr>`
      : expList.map(c => `<tr class="hover:bg-slate-50">
          <td class="font-bold text-[#0284c7] font-mono">${escapeHtml(c.contractNumber || 'CTR')}</td>
          <td class="font-semibold">${escapeHtml(c.employeeName)}</td>
          <td>${escapeHtml(c.contractType)}</td>
          <td class="text-center"><span class="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-300 text-amber-800 text-[10px] font-bold">${c.daysRemaining ?? 0}d left</span></td>
          <td class="text-center"><button type="button" onclick="renewHrContract('${c.id}')" class="px-2.5 py-1 rounded bg-[#0284c7] hover:bg-[#0369a1] text-white text-[10px] font-bold cursor-pointer">Renew</button></td>
        </tr>`).join('');
  }

  // 2. Employees Filter + Directory
  const deptFilter = document.getElementById('hrEmpDeptFilter');
  if (deptFilter) {
    const curVal = deptFilter.value;
    const depts = cachedHrData.departments || [];
    deptFilter.innerHTML = `<option value="">All Departments</option>` + depts.map(d => `<option value="${escapeHtml(d.name)}">${escapeHtml(d.name)}</option>`).join('');
    deptFilter.value = curVal;
  }
  if (typeof renderDehabEmployeesTable === 'function') renderDehabEmployeesTable();

  // 3–6. Contracts, Grades, Allowances, Departments
  renderHrContractsTable();
  renderHrGradesTable();
  renderHrAllowancesTable();
  renderHrDepartmentsTable();

  // 7. Attendance Terminal
  if (typeof renderAttendanceViews === 'function') renderAttendanceViews();

  // 8. Leave Management (Requests + Balances + KPIs)
  renderHrLeaveView();

  // 9 & 10. Payroll (Batch + Individual + KPIs)
  renderHrPayrollViews();

  // 11. Overtime (OT) — KPIs + Filters + Approval Workflow
  renderHrOvertimeTable();

  // 12. Absence Tracking — KPIs + Filters + Deduction Preview
  renderHrAbsencesTable();

  // 13. Salary Advances
  const advHead = document.getElementById('hrAdvHead');
  const advBody = document.getElementById('hrAdvBody');
  if (advHead && advBody) {
    advHead.innerHTML = `<tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-700">
      <th class="py-3 px-4">Date</th><th class="py-3 px-4">Employee</th><th class="py-3 px-4 text-right">Amount</th><th class="py-3 px-4 text-right">Monthly Ded.</th><th class="py-3 px-4 text-right">Remaining</th><th class="py-3 px-4 text-center">Status</th><th class="py-3 px-4 text-right">Action</th>
    </tr>`;
    const list = cachedHrData.advances || [];
    advBody.innerHTML = list.length === 0
      ? `<tr><td colspan="7" class="py-8 text-center text-slate-400">No salary advances issued yet.</td></tr>`
      : list.map(av => `<tr class="hover:bg-slate-50">
        <td class="py-3 px-4 text-slate-600">${av.date}</td><td class="py-3 px-4 font-bold text-slate-900">${av.employeeName}</td>
        <td class="py-3 px-4 text-right tabular-nums">${fmt(av.amountEtb)} ETB</td>
        <td class="py-3 px-4 text-right tabular-nums">${fmt(av.monthlyDeductionEtb)} ETB</td>
        <td class="py-3 px-4 text-right font-bold text-rose-700 tabular-nums">${fmt(av.remainingBalanceEtb)} ETB</td>
        <td class="py-3 px-4 text-center"><span class="badge-pill ${av.status === 'SETTLED' ? 'badge-paid' : 'badge-held'}">${av.status}</span></td>
        <td class="py-3 px-4 text-right"><button onclick="deleteHrItem('advances','${av.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button></td>
      </tr>`).join('');
  }

  if (typeof renderDehabExtendedHrPages === 'function') renderDehabExtendedHrPages();
  refreshIcons();
}

function switchPayrollSubTab(tab) {
  ['batch', 'individual', 'advances'].forEach(t => {
    document.getElementById(`paySubPane-${t}`)?.classList.toggle('hidden', t !== tab);
    const btn = document.getElementById(`paySubTabBtn-${t}`);
    if (btn) {
      btn.className = t === tab
        ? 'px-4 py-2 font-bold border-b-2 border-[#0284c7] text-[#0284c7] cursor-pointer'
        : 'px-4 py-2 font-semibold text-slate-500 hover:text-slate-800 cursor-pointer';
    }
  });
}

function calcEthTaxClient(taxable) {
  const t = Number(taxable || 0);
  if (t <= 600) return 0;
  if (t <= 1650) return Math.max(0, t * 0.10 - 60);
  if (t <= 3200) return Math.max(0, t * 0.15 - 142.5);
  if (t <= 5250) return Math.max(0, t * 0.20 - 302.5);
  if (t <= 7800) return Math.max(0, t * 0.25 - 565);
  if (t <= 10900) return Math.max(0, t * 0.30 - 955);
  return Math.max(0, t * 0.35 - 1500);
}

function switchGenPayrollTab(tab) {
  ['batch', 'office_ind', 'individual'].forEach(t => {
    document.getElementById(`genPayPane-${t}`)?.classList.toggle('hidden', t !== tab);
    const btn = document.getElementById(`genPayTabBtn-${t}`);
    if (btn) {
      btn.className = t === tab
        ? 'px-3 py-2 font-bold border-b-2 border-[#0284c7] text-[#0284c7] cursor-pointer whitespace-nowrap'
        : 'px-3 py-2 font-semibold text-slate-500 hover:text-slate-800 cursor-pointer whitespace-nowrap';
    }
  });
  const kindEl = document.getElementById('hrModalKind');
  if (kindEl) {
    kindEl.value = tab === 'individual' ? 'payroll_individual' : (tab === 'office_ind' ? 'payroll_office_individual' : 'payroll');
  }
}

function onSelectOfficePayEmployee() {
  const sel = document.getElementById('hrOffIndEmp');
  if (!sel) return;
  const emp = (cachedHrData.employees || []).find(e => e.id === sel.value);
  if (!emp) return;
  const accEl = document.getElementById('hrOffIndAccountInfo');
  if (accEl) {
    accEl.textContent = `${emp.bankName || 'Bank not set'} · Acc: ${emp.bankAccount || '—'} · Dept: ${emp.department || 'Office'}`;
  }
  if (document.getElementById('hrOffIndBase')) document.getElementById('hrOffIndBase').value = Number(emp.basicSalary || 0);
  if (document.getElementById('hrOffIndAllow')) document.getElementById('hrOffIndAllow').value = Number(emp.monthlyAllowance || 0);
  if (document.getElementById('hrOffIndOtBonus')) document.getElementById('hrOffIndOtBonus').value = 0;
  if (document.getElementById('hrOffIndDed')) document.getElementById('hrOffIndDed').value = 0;
  recalcIndividualOfficePayroll();
}

function recalcIndividualOfficePayroll() {
  const sel = document.getElementById('hrOffIndEmp');
  const emp = sel ? (cachedHrData.employees || []).find(e => e.id === sel.value) : null;
  const base = Number(document.getElementById('hrOffIndBase')?.value || 0);
  const allow = Number(document.getElementById('hrOffIndAllow')?.value || 0);
  const otBonus = Number(document.getElementById('hrOffIndOtBonus')?.value || 0);
  const extraDed = Number(document.getElementById('hrOffIndDed')?.value || 0);

  const gross = base + allow + otBonus;
  const taxable = Math.max(0, base + otBonus);
  const tax = emp?.taxExempt ? 0 : Math.round(calcEthTaxClient(taxable) * 100) / 100;
  const pen7 = emp?.pensionExempt ? 0 : Math.round(base * 0.07 * 100) / 100;
  const pen11 = emp?.pensionExempt ? 0 : Math.round(base * 0.11 * 100) / 100;
  const totalDed = Math.round((tax + pen7 + extraDed) * 100) / 100;
  const netPay = Math.max(0, Math.round((gross - totalDed) * 100) / 100);

  const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (document.getElementById('hrOffIndGross')) document.getElementById('hrOffIndGross').textContent = `${fmt(gross)} ETB`;
  if (document.getElementById('hrOffIndTax')) document.getElementById('hrOffIndTax').textContent = `${fmt(tax)} ETB`;
  if (document.getElementById('hrOffIndPen7')) document.getElementById('hrOffIndPen7').textContent = `${fmt(pen7)} ETB`;
  if (document.getElementById('hrOffIndPen11')) document.getElementById('hrOffIndPen11').textContent = `${fmt(pen11)} ETB`;
  if (document.getElementById('hrOffIndNet')) document.getElementById('hrOffIndNet').textContent = `${fmt(netPay)} ETB`;
  if (document.getElementById('hrOffIndFormula')) {
    document.getElementById('hrOffIndFormula').innerHTML =
      `<strong>Formula:</strong> Gross (${fmt(base)} Base + ${fmt(allow)} Allow + ${fmt(otBonus)} OT/Bonus = <strong>${fmt(gross)}</strong>) &minus; [Tax (${fmt(tax)}) + 7% Pen (${fmt(pen7)}) + Ded (${fmt(extraDed)})] = <strong class="text-emerald-700">${fmt(netPay)} ETB Net Pay</strong>`;
  }
}

function recalcCommissionTotal() {
  const c = Number(document.getElementById('hrIndContainers')?.value || 0);
  const r = Number(document.getElementById('hrIndRate')?.value || 0);
  const t = document.getElementById('hrIndTotal');
  if (t && (c > 0 || r > 0)) t.value = (c * r).toFixed(2);
}

let hrModalEditId = null;

function filterEmployeesByDept(deptName) {
  switchView('hr-employees');
  setTimeout(() => {
    const sel = document.getElementById('hrEmpDeptFilter');
    if (sel) { sel.value = deptName || ''; if (typeof hrEmpCurrentPage !== 'undefined') hrEmpCurrentPage = 1; renderDehabEmployeesTable(); }
  }, 50);
}

function renderHrContractsTable() {
  const conHead = document.getElementById('hrConHead');
  const conBody = document.getElementById('hrConBody');
  const all = cachedHrData.contracts || [];
  const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const activeCnt = all.filter(c => (c.expiryStatus || c.status) === 'ACTIVE').length;
  const expSoonCnt = all.filter(c => c.expiryStatus === 'EXPIRING').length;
  const expCnt = all.filter(c => ['EXPIRED', 'TERMINATED'].includes(c.expiryStatus || c.status)).length;
  if (document.getElementById('hrConKpiTotal')) document.getElementById('hrConKpiTotal').textContent = all.length;
  if (document.getElementById('hrConKpiActive')) document.getElementById('hrConKpiActive').textContent = activeCnt;
  if (document.getElementById('hrConKpiExpiring')) document.getElementById('hrConKpiExpiring').textContent = expSoonCnt;
  if (document.getElementById('hrConKpiExpired')) document.getElementById('hrConKpiExpired').textContent = expCnt;

  if (!conHead || !conBody) return;
  conHead.innerHTML = `<tr>
    <th>Contract No.</th><th>Employee</th><th>Type</th><th>Start</th><th>End / Countdown</th><th class="text-right">Salary / Rate</th><th>Status</th><th class="text-right">Actions</th>
  </tr>`;

  const q = (document.getElementById('hrConSearch')?.value || '').toLowerCase().trim();
  const statF = (document.getElementById('hrConStatusFilter')?.value || '').toUpperCase();
  const typeF = document.getElementById('hrConTypeFilter')?.value || '';

  const list = all.filter(c => {
    const st = (c.expiryStatus || c.status || 'ACTIVE').toUpperCase();
    if (statF && st !== statF) return false;
    if (typeF && c.contractType !== typeF) return false;
    if (!q) return true;
    return (c.contractNumber || '').toLowerCase().includes(q) || (c.employeeName || '').toLowerCase().includes(q) || (c.notes || '').toLowerCase().includes(q);
  });

  conBody.innerHTML = list.length === 0
    ? `<tr><td colspan="8" class="py-8 text-center text-slate-400">No contracts match your filter.</td></tr>`
    : list.map(c => {
      const st = (c.expiryStatus || c.status || 'ACTIVE').toUpperCase();
      const badgeCls = st === 'ACTIVE' ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
        : st === 'EXPIRING' ? 'bg-amber-50 border-amber-300 text-amber-800'
        : 'bg-rose-50 border-rose-200 text-rose-700';
      const cdText = !c.endDate ? 'Indefinite'
        : c.daysRemaining === null ? c.endDate
        : c.daysRemaining < 0 ? `${c.endDate} (${Math.abs(c.daysRemaining)}d ago)`
        : `${c.endDate} (${c.daysRemaining}d left)`;
      return `<tr class="hover:bg-slate-50">
        <td class="font-bold text-[#0284c7] font-mono">${escapeHtml(c.contractNumber || 'CTR')}</td>
        <td class="font-bold text-slate-900">${escapeHtml(c.employeeName)}</td>
        <td>${escapeHtml(c.contractType)}</td>
        <td class="whitespace-nowrap">${escapeHtml(c.startDate || '—')}</td>
        <td class="whitespace-nowrap font-semibold ${st === 'EXPIRED' ? 'text-rose-700' : st === 'EXPIRING' ? 'text-amber-700' : 'text-slate-700'}">${escapeHtml(cdText)}</td>
        <td class="text-right font-bold tabular-nums">${fmt(c.salaryEtb)} ETB</td>
        <td><span class="px-2 py-0.5 rounded border text-[10px] font-bold ${badgeCls}">${st}</span></td>
        <td class="text-right whitespace-nowrap">
          <div class="inline-flex items-center gap-1">
            <button type="button" onclick="openHrModal('contract','${c.id}')" class="px-2 py-1 rounded bg-sky-50 text-[#0284c7] hover:bg-sky-100 text-[10px] font-bold cursor-pointer">Edit</button>
            <button type="button" onclick="renewHrContract('${c.id}')" class="px-2 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[10px] font-bold cursor-pointer">Renew</button>
            <button type="button" onclick="printHrContract('${c.id}')" class="px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[10px] font-bold cursor-pointer">Print</button>
            <button type="button" onclick="deleteHrItem('contracts','${c.id}')" class="px-2 py-1 text-rose-500 hover:underline text-[10px] font-bold cursor-pointer">Delete</button>
          </div>
        </td>
      </tr>`;
    }).join('');
}

function renderHrGradesTable() {
  const grdHead = document.getElementById('hrGradeHead');
  const grdBody = document.getElementById('hrGradeBody');
  if (!grdHead || !grdBody) return;
  grdHead.innerHTML = `<tr>
    <th>Code</th><th>Grade Name</th><th>Level</th><th>Salary Band (ETB)</th><th class="text-center">Annual Leave</th><th class="text-center">Probation</th><th class="text-center">Employees</th><th class="text-right">Actions</th>
  </tr>`;
  const q = (document.getElementById('hrGradeSearch')?.value || '').toLowerCase().trim();
  const list = (cachedHrData.grades || []).filter(g => !q || (g.code || '').toLowerCase().includes(q) || (g.title || '').toLowerCase().includes(q));
  grdBody.innerHTML = list.length === 0
    ? `<tr><td colspan="8" class="py-8 text-center text-slate-400">No grades configured. Click "Load Standard Grades" or "+ Add Grade".</td></tr>`
    : list.map(g => `<tr class="hover:bg-slate-50">
      <td class="font-bold text-[#0284c7] font-mono">${escapeHtml(g.code)}</td>
      <td class="font-semibold text-slate-900">${escapeHtml(g.title)}</td>
      <td>Level ${escapeHtml(g.level || '1')}</td>
      <td class="tabular-nums font-semibold">${Number(g.minSalary || 0).toLocaleString()} – ${Number(g.maxSalary || 0).toLocaleString()} ETB</td>
      <td class="text-center">${g.annualLeaveDays || 25} days/yr</td>
      <td class="text-center">${g.probationDays ?? 60}d</td>
      <td class="text-center"><span class="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-[#0284c7] font-bold text-[10px]">${g.employeeCount ?? 0}</span></td>
      <td class="text-right whitespace-nowrap space-x-2">
        <button type="button" onclick="openHrModal('grade','${g.id}')" class="text-[#0284c7] hover:underline font-bold cursor-pointer">Edit</button>
        <button type="button" onclick="deleteHrItem('grades','${g.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button>
      </td>
    </tr>`).join('');
}

function renderHrAllowancesTable() {
  const alwHead = document.getElementById('hrAllowHead');
  const alwBody = document.getElementById('hrAllowBody');
  const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (!alwHead || !alwBody) return;
  alwHead.innerHTML = `<tr>
    <th>Code</th><th>Name</th><th>Calculation</th><th class="text-right">Amount</th><th>Frequency</th><th>Applies To</th><th class="text-center">Tax Rule</th><th class="text-center">Status</th><th class="text-right">Actions</th>
  </tr>`;
  const q = (document.getElementById('hrAllowSearch')?.value || '').toLowerCase().trim();
  const taxF = (document.getElementById('hrAllowTaxFilter')?.value || '').toUpperCase();
  const freqF = (document.getElementById('hrAllowFreqFilter')?.value || '').toUpperCase();
  const list = (cachedHrData.allowances || []).filter(a => {
    if (taxF === 'TAXABLE' && a.taxable === false) return false;
    if (taxF === 'EXEMPT' && a.taxable !== false) return false;
    if (freqF && (a.frequency || 'MONTHLY').toUpperCase() !== freqF) return false;
    if (!q) return true;
    return (a.code || '').toLowerCase().includes(q) || (a.name || '').toLowerCase().includes(q) || (a.customerName || '').toLowerCase().includes(q) || (a.employeeName || '').toLowerCase().includes(q);
  });
  alwBody.innerHTML = list.length === 0
    ? `<tr><td colspan="9" class="py-8 text-center text-slate-400">No allowance types match your filter.</td></tr>`
    : list.map(a => {
      const target = a.customerName ? `Client: ${a.customerName}` : a.employeeName ? `Emp: ${a.employeeName}` : a.departmentName ? `Dept: ${a.departmentName}` : 'All Staff';
      const isActive = a.active !== false;
      return `<tr class="hover:bg-slate-50">
        <td class="font-bold text-[#0284c7] font-mono">${escapeHtml(a.code || 'ALW')}</td>
        <td class="font-bold text-slate-900">${escapeHtml(a.name)}</td>
        <td class="text-slate-600">${a.calculationType === 'PERCENT' ? '% of Base' : 'Fixed ETB'}</td>
        <td class="text-right font-semibold tabular-nums">${a.calculationType === 'PERCENT' ? `${a.defaultAmount || 0}%` : `${fmt(a.defaultAmount)} ETB`}</td>
        <td>${(a.frequency || 'MONTHLY') === 'ONE_TIME' ? 'One-Time / Per-Job' : 'Monthly'}</td>
        <td class="text-xs text-slate-600">${escapeHtml(target)}</td>
        <td class="text-center">${a.taxable !== false ? '<span class="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[10px]">Taxable</span>' : `<span class="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-bold text-[10px]">Exempt${a.exemptLimitEtb > 0 ? ` ≤${Number(a.exemptLimitEtb).toLocaleString()}` : ''}</span>`}</td>
        <td class="text-center"><button type="button" onclick="toggleAllowanceActive('${a.id}', ${!isActive})" class="px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${isActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500 border border-slate-200'}">${isActive ? 'ACTIVE' : 'INACTIVE'}</button></td>
        <td class="text-right whitespace-nowrap space-x-2">
          <button type="button" onclick="openHrModal('allowance','${a.id}')" class="text-[#0284c7] hover:underline font-bold cursor-pointer">Edit</button>
          <button type="button" onclick="deleteHrItem('allowances','${a.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button>
        </td>
      </tr>`;
    }).join('');
}

function renderHrDepartmentsTable() {
  const depHead = document.getElementById('hrDeptHead');
  const depBody = document.getElementById('hrDeptBody');
  const o = cachedHrData.overview || {};
  const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const all = o.departmentBreakdown || cachedHrData.departments || [];
  const q = (document.getElementById('hrDeptSearch')?.value || '').toLowerCase().trim();
  const list = all.filter(d => !q || (d.code || '').toLowerCase().includes(q) || (d.name || '').toLowerCase().includes(q) || (d.headName || '').toLowerCase().includes(q) || (d.location || '').toLowerCase().includes(q));
  if (document.getElementById('hrDeptCountHeader')) document.getElementById('hrDeptCountHeader').textContent = `Departments (${list.length})`;
  if (!depHead || !depBody) return;
  depHead.innerHTML = `<tr>
    <th>Code</th><th>Department Name</th><th>Head</th><th>Branch / Location</th><th class="text-center">Staff</th><th class="text-right">Monthly Payroll Cost</th><th class="text-right">Actions</th>
  </tr>`;
  depBody.innerHTML = list.length === 0
    ? `<tr><td colspan="7" class="py-8 text-center text-slate-400">No departments found.</td></tr>`
    : list.map(d => `<tr class="hover:bg-slate-50">
      <td class="font-bold text-[#0284c7] font-mono">${escapeHtml(d.code || (d.name || '').slice(0, 4).toUpperCase())}</td>
      <td class="font-bold text-slate-900">${escapeHtml(d.name)}${d.isSystem ? ' <span class="ml-1.5 px-1.5 py-0.5 rounded bg-sky-50 border border-sky-200 text-[#0284c7] text-[9.5px] font-bold">System</span>' : ''}<div class="text-[10px] font-normal text-slate-400">${escapeHtml(d.description || '')}</div></td>
      <td class="text-slate-700">${escapeHtml(d.headName || '—')}</td>
      <td class="text-slate-600">${escapeHtml(d.location || 'Addis Head Office')}</td>
      <td class="text-center"><button type="button" onclick="filterEmployeesByDept('${escapeHtml(d.name)}')" class="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-[#0284c7] font-bold text-[11px] cursor-pointer hover:bg-sky-100">${d.employeeCount ?? 0}</button></td>
      <td class="text-right font-bold tabular-nums text-slate-800">${fmt(d.monthlyPayrollCost || 0)} ETB</td>
      <td class="text-right whitespace-nowrap space-x-2">
        <button type="button" onclick="openHrModal('department','${d.id}')" class="text-[#0284c7] hover:underline font-bold cursor-pointer">Edit</button>
        ${d.isSystem ? '<span class="text-slate-400 font-semibold text-[10px] inline-flex items-center gap-0.5">Locked</span>' : `<button type="button" onclick="deleteHrDepartmentSafe('${d.id}', ${d.employeeCount ?? 0}, '${escapeHtml(d.name)}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button>`}
      </td>
    </tr>`).join('');
}

async function seedStandardGrades() {
  try {
    const res = await fetch('/api/hr/grades/seed-defaults', { method: 'POST' });
    if (res.ok) {
      showToast('✅ Standard grades loaded!', 'success');
      await loadHrData();
    }
  } catch (err) { console.error(err); }
}

async function toggleAllowanceActive(id, newVal) {
  try {
    const res = await fetch(`/api/hr/allowances/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: newVal })
    });
    if (res.ok) await loadHrData();
  } catch (err) { console.error(err); }
}

async function deleteHrDepartmentSafe(id, count, name) {
  const msg = count > 0
    ? `⚠️ Department "${name}" has ${count} active employee(s).\n\nAre you sure you want to delete it?`
    : `Delete department "${name}"?`;
  if (!confirm(msg)) return;
  try {
    const res = await fetch(`/api/hr/departments/${id}`, { method: 'DELETE' });
    if (res.ok) await loadHrData();
  } catch (err) { console.error(err); }
}

function onHrCtrEmpChange() {
  const sel = document.getElementById('hrCtrEmp');
  if (!sel || hrModalEditId) return;
  const opt = sel.options[sel.selectedIndex];
  const salInp = document.getElementById('hrCtrSalary');
  if (opt && salInp && opt.dataset.salary) salInp.value = opt.dataset.salary;
}

function renewHrContract(id) {
  const c = (cachedHrData.contracts || []).find(x => x.id === id);
  if (!c) return;
  openHrModal('contract', null);
  setTimeout(() => {
    const empSel = document.getElementById('hrCtrEmp');
    if (empSel) empSel.value = c.employeeName;
    if (document.getElementById('hrCtrType')) document.getElementById('hrCtrType').value = c.contractType || 'Fixed-Term';
    if (document.getElementById('hrCtrSalary')) document.getElementById('hrCtrSalary').value = c.salaryEtb || 0;
    const newStart = c.endDate || new Date().toISOString().slice(0, 10);
    const parts = newStart.split('-').map(Number);
    const endObj = parts.length === 3 ? new Date(parts[0] + 1, parts[1] - 1, parts[2]) : new Date();
    const pad = (n) => String(n).padStart(2, '0');
    if (document.getElementById('hrCtrStart')) document.getElementById('hrCtrStart').value = newStart;
    if (document.getElementById('hrCtrEnd')) document.getElementById('hrCtrEnd').value = `${endObj.getFullYear()}-${pad(endObj.getMonth() + 1)}-${pad(endObj.getDate())}`;
    if (document.getElementById('hrCtrNotes')) document.getElementById('hrCtrNotes').value = `Renewal of ${c.contractNumber || 'previous contract'}`;
    document.getElementById('hrModalTitle').textContent = `Renew Contract — ${c.employeeName}`;
  }, 20);
}

function printHrContract(id) {
  const c = (cachedHrData.contracts || []).find(x => x.id === id);
  if (!c) return;
  const emp = (cachedHrData.employees || []).find(e => e.id === c.employeeId || (e.fullName || '').toLowerCase() === (c.employeeName || '').toLowerCase());
  const win = window.open('', '_blank', 'width=850,height=950');
  if (!win) return alert('Allow pop-ups to print the contract.');
  win.document.write(`<!DOCTYPE html><html><head><title>Employment Contract — ${escapeHtml(c.contractNumber || '')}</title>
    <style>body{font-family:Arial,sans-serif;color:#0f172a;padding:36px;max-width:760px;margin:0 auto;line-height:1.6;font-size:13px;}
    h1{color:#0284c7;margin:0;font-size:20px;} .hdr{border-bottom:3px solid #0284c7;padding-bottom:10px;margin-bottom:20px;display:flex;justify-content:space-between;}
    .box{border:1px solid #cbd5e1;border-radius:8px;padding:12px 16px;background:#f8fafc;margin:14px 0;}
    .sig{display:flex;justify-content:space-between;margin-top:52px;} .sig div{width:42%;border-top:1px solid #334155;padding-top:6px;text-align:center;font-size:12px;}</style>
    </head><body>
    <div class="hdr"><div><h1>NOHADA TRADING PLC</h1><div style="font-size:12px;color:#475569;">Employment Contract Agreement</div></div>
    <div style="text-align:right;font-size:12px;"><strong>${escapeHtml(c.contractNumber || 'CTR')}</strong><br>Status: ${escapeHtml(c.status || 'ACTIVE')}</div></div>
    <p>This Employment Contract is entered into between <strong>Nohada Trading PLC</strong> (Employer, Addis Ababa, Ethiopia) and <strong>${escapeHtml(c.employeeName)}</strong> (Employee${emp?.nationalId ? `, ID: ${escapeHtml(emp.nationalId)}` : ''}).</p>
    <div class="box">
      <strong>Contract Type:</strong> ${escapeHtml(c.contractType)}<br>
      <strong>Position / Department:</strong> ${escapeHtml(emp?.roleTitle || '—')} / ${escapeHtml(emp?.department || '—')}<br>
      <strong>Start Date:</strong> ${escapeHtml(c.startDate || '—')} &nbsp;·&nbsp; <strong>End Date:</strong> ${escapeHtml(c.endDate || 'Indefinite')}<br>
      <strong>Probation Period:</strong> ${c.probationDays ?? 60} Days<br>
      <strong>Basic Monthly Salary / Rate:</strong> ETB ${Number(c.salaryEtb || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
    </div>
    ${c.notes ? `<p><strong>Terms &amp; Notes:</strong> ${escapeHtml(c.notes)}</p>` : ''}
    <p>Both parties agree to abide by the Ethiopian Labor Proclamation and Nohada Trading PLC internal policies.</p>
    <div class="sig"><div>Employer Signature &amp; Stamp<br>Nohada Trading PLC</div><div>Employee Signature<br>${escapeHtml(c.employeeName)}</div></div>
    <script>setTimeout(()=>window.print(),300);</script></body></html>`);
  win.document.close();
}

function openHrModal(kind, editId = null) {
  hrModalEditId = editId;
  if (kind === 'employee') {
    openAddEmployeeModal();
    return;
  }
  document.getElementById('hrModalKind').value = kind;
  const titleEl = document.getElementById('hrModalTitle');
  const fieldsEl = document.getElementById('hrModalFields');
  const empOptions = (cachedHrData.employees || []).map(e => `<option value="${e.id}" data-name="${escapeHtml(e.fullName)}" data-rate="${e.commissionPerContainer || 0}" data-salary="${Number(e.basicSalary || 0)}">${escapeHtml(e.employeeCode || 'EMP')} — ${escapeHtml(e.fullName)} (${escapeHtml(e.payType || 'SALARIED')})</option>`).join('');

  if (kind === 'employee') {
    titleEl.textContent = 'Add New Employee (Office or Commission)';
    fieldsEl.innerHTML = `
      <div><label class="block font-bold mb-1">Full Name *</label><input id="hrEmpName" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="e.g. Tigist Alemayehu"></div>
      <div class="grid grid-cols-2 gap-2">
        <div><label class="block font-bold mb-1">Department</label><select id="hrEmpDept" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"><option>Operations</option><option>Finance</option><option>Djibouti</option><option>Transport</option><option>Office Admin</option></select></div>
        <div><label class="block font-bold mb-1">Role / Title</label><input id="hrEmpRole" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="e.g. Port Transiter"></div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div><label class="block font-bold mb-1">Compensation Type</label><select id="hrEmpPayType" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"><option value="SALARIED">Monthly Salaried (Office)</option><option value="COMMISSION">Per-Container Commission</option><option value="BOTH">Both (Salary + Commission)</option></select></div>
        <div><label class="block font-bold mb-1">Commission / Container (ETB)</label><input type="number" id="hrEmpCommRate" value="0" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="e.g. 2500"></div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div><label class="block font-bold mb-1">Grade</label><input id="hrEmpGrade" value="G-3" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Phone</label><input id="hrEmpPhone" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="0911..."></div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div><label class="block font-bold mb-1">Basic Salary (ETB)</label><input type="number" id="hrEmpSalary" value="0" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Monthly Allowance (ETB)</label><input type="number" id="hrEmpAllowance" value="0" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
      </div>
      <div><label class="block font-bold mb-1">Bank / Telebirr Account</label><input id="hrEmpBank" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="CBE / Telebirr #"></div>
    `;
  } else if (kind === 'contract') {
    const existing = hrModalEditId ? (cachedHrData.contracts || []).find(x => x.id === hrModalEditId) : null;
    titleEl.textContent = existing ? `Edit Contract — ${existing.contractNumber}` : 'New Contract';
    const today = new Date().toISOString().slice(0, 10);
    const ctrEmpOpts = (cachedHrData.employees || []).map(e =>
      `<option value="${escapeHtml(e.fullName)}" data-id="${e.id}" data-salary="${e.basicSalary || 0}" ${existing && existing.employeeName === e.fullName ? 'selected' : ''}>${escapeHtml(e.employeeCode || 'EMP')} - ${escapeHtml(e.fullName)}</option>`
    ).join('');
    fieldsEl.innerHTML = `
      <div><label class="block font-bold mb-1">Employee *</label><select id="hrCtrEmp" onchange="onHrCtrEmpChange()" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${ctrEmpOpts || '<option value="">Add employees first</option>'}</select></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Contract Type</label><select id="hrCtrType" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
          ${['Permanent', 'Fixed-Term', 'Probation', 'Commission Agreement'].map(t => `<option ${existing?.contractType === t ? 'selected' : ''}>${t}</option>`).join('')}
        </select></div>
        <div><label class="block font-bold mb-1">Basic Salary / Rate (ETB)</label><input type="number" id="hrCtrSalary" value="${existing?.salaryEtb ?? 0}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
      </div>
      <div class="grid grid-cols-3 gap-3">
        <div><label class="block font-bold mb-1">Start Date *</label><input type="date" id="hrCtrStart" value="${existing?.startDate || today}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">End Date</label><input type="date" id="hrCtrEnd" value="${existing?.endDate || ''}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Probation (Days)</label><input type="number" id="hrCtrProb" value="${existing?.probationDays ?? 60}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
      </div>
      <div class="grid grid-cols-2 gap-3 items-center">
        <div><label class="block font-bold mb-1">Status</label><select id="hrCtrStatus" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
          <option value="ACTIVE" ${(existing?.status || 'ACTIVE') === 'ACTIVE' ? 'selected' : ''}>Active</option>
          <option value="EXPIRED" ${existing?.status === 'EXPIRED' ? 'selected' : ''}>Expired</option>
          <option value="TERMINATED" ${existing?.status === 'TERMINATED' ? 'selected' : ''}>Terminated</option>
        </select></div>
        <label class="flex items-center gap-2 text-xs font-semibold cursor-pointer pt-4"><input type="checkbox" id="hrCtrSyncSal" class="w-4 h-4 accent-[#0284c7]"> Sync Salary to Employee Profile</label>
      </div>
      <div><label class="block font-bold mb-1">Notes / Terms</label><textarea id="hrCtrNotes" rows="2" class="w-full border border-slate-300 rounded-lg px-3 py-2">${escapeHtml(existing?.notes || '')}</textarea></div>
    `;
    if (!existing) setTimeout(onHrCtrEmpChange, 10);
  } else if (kind === 'grade') {
    const existing = hrModalEditId ? (cachedHrData.grades || []).find(x => x.id === hrModalEditId) : null;
    titleEl.textContent = existing ? `Edit Grade — ${existing.code}` : 'Add Grade & Level';
    fieldsEl.innerHTML = `
      <div class="grid grid-cols-3 gap-3">
        <div><label class="block font-bold mb-1">Code *</label><input id="hrGrdCode" value="${escapeHtml(existing?.code || '')}" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="e.g. G-1"></div>
        <div><label class="block font-bold mb-1">Grade Name *</label><input id="hrGrdTitle" value="${escapeHtml(existing?.title || '')}" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="e.g. Senior Officer"></div>
        <div><label class="block font-bold mb-1">Level</label><input type="number" id="hrGrdLevel" value="${escapeHtml(existing?.level || '1')}" min="1" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div><label class="block font-bold mb-1">Min Salary</label><input type="number" id="hrGrdMin" value="${existing?.minSalary ?? 0}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Max Salary</label><input type="number" id="hrGrdMax" value="${existing?.maxSalary ?? 0}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Annual Leave</label><input type="number" id="hrGrdLeave" value="${existing?.annualLeaveDays ?? 25}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Probation (d)</label><input type="number" id="hrGrdProb" value="${existing?.probationDays ?? 60}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
      </div>
      <div><label class="block font-bold mb-1">Description</label><input id="hrGrdDesc" value="${escapeHtml(existing?.description || '')}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
    `;
  } else if (kind === 'allowance') {
    const existing = hrModalEditId ? (cachedHrData.allowances || []).find(x => x.id === hrModalEditId) : null;
    titleEl.textContent = existing ? `Edit Allowance — ${existing.name}` : 'Add Allowance Type';
    const customerNames = Array.from(new Set([
      ...(cachedClientsSummary || []).map(c => c.clientName).filter(Boolean),
      ...(currentJobs || []).map(j => j.consignee?.name || j.customerName).filter(Boolean)
    ])).sort();
    const custOpts = '<option value="">-- All / Company Standard --</option>' + customerNames.map(c => `<option value="${escapeHtml(c)}" ${existing?.customerName === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('');
    const alwEmpOpts = '<option value="">-- All Employees --</option>' + (cachedHrData.employees || []).map(e => `<option value="${escapeHtml(e.fullName)}" ${existing?.employeeName === e.fullName ? 'selected' : ''}>${escapeHtml(e.employeeCode || 'EMP')} - ${escapeHtml(e.fullName)}</option>`).join('');
    const alwDeptOpts = '<option value="">-- All Departments --</option>' + (cachedHrData.departments || []).map(d => `<option value="${escapeHtml(d.name)}" ${existing?.departmentName === d.name ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('');
    fieldsEl.innerHTML = `
      <div class="grid grid-cols-3 gap-3">
        <div><label class="block font-bold mb-1">Code *</label><input id="hrAlwCode" value="${escapeHtml(existing?.code || '')}" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="e.g. TRN"></div>
        <div class="col-span-2"><label class="block font-bold mb-1">Name *</label><input id="hrAlwName" value="${escapeHtml(existing?.name || '')}" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="e.g. Transport Allowance"></div>
      </div>
      <div class="grid grid-cols-3 gap-3">
        <div><label class="block font-bold mb-1">Calc Type</label><select id="hrAlwCalcType" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"><option value="FIXED" ${(existing?.calculationType || 'FIXED') === 'FIXED' ? 'selected' : ''}>Fixed (ETB)</option><option value="PERCENT" ${existing?.calculationType === 'PERCENT' ? 'selected' : ''}>% of Base</option></select></div>
        <div><label class="block font-bold mb-1">Amount</label><input type="number" id="hrAlwAmt" value="${existing?.defaultAmount ?? 0}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Frequency</label><select id="hrAlwFreq" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"><option value="MONTHLY" ${(existing?.frequency || 'MONTHLY') === 'MONTHLY' ? 'selected' : ''}>Monthly</option><option value="ONE_TIME" ${existing?.frequency === 'ONE_TIME' ? 'selected' : ''}>One-Time / Job</option></select></div>
      </div>
      <div class="grid grid-cols-3 gap-3">
        <div><label class="block font-bold mb-1">Customer (Opt.)</label><select id="hrAlwCustomer" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${custOpts}</select></div>
        <div><label class="block font-bold mb-1">Department (Opt.)</label><select id="hrAlwDept" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${alwDeptOpts}</select></div>
        <div><label class="block font-bold mb-1">Employee (Opt.)</label><select id="hrAlwEmp" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${alwEmpOpts}</select></div>
      </div>
      <div class="grid grid-cols-2 gap-3 items-center">
        <div><label class="block font-bold mb-1">Tax-Exempt Cap (ETB)</label><input type="number" id="hrAlwExemptCap" value="${existing?.exemptLimitEtb ?? 0}" placeholder="e.g. 600" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <label class="flex items-center gap-2 text-xs font-semibold cursor-pointer pt-4"><input type="checkbox" id="hrAlwTaxable" ${existing?.taxable !== false ? 'checked' : ''} class="w-4 h-4 accent-[#0284c7]"> Subject to Income Tax</label>
      </div>
      <div><label class="block font-bold mb-1">Description</label><input id="hrAlwDesc" value="${escapeHtml(existing?.description || '')}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
    `;
  } else if (kind === 'attendance') {
    const existing = hrModalEditId ? (cachedHrData.attendance || []).find(x => x.id === hrModalEditId) : null;
    titleEl.textContent = existing ? `Edit Attendance — ${existing.employeeName}` : 'Log Daily Attendance';
    const today = (typeof getEthTodayClient === 'function' ? getEthTodayClient().dateStr : new Date().toISOString().slice(0, 10));
    const selOpts = (cachedHrData.employees || []).map(e => `<option value="${e.id}" data-name="${escapeHtml(e.fullName)}" ${existing && (existing.employeeId === e.id || existing.employeeName === e.fullName) ? 'selected' : ''}>${escapeHtml(e.employeeCode || 'EMP')} — ${escapeHtml(e.fullName)}</option>`).join('');
    const curSt = ((existing?.status || 'PRESENT') === 'PRESENT_OFFICE' ? 'PRESENT' : (existing?.status || 'PRESENT')).toUpperCase();
    fieldsEl.innerHTML = `
      <div><label class="block font-bold mb-1">Employee *</label><select id="hrAttEmp" ${existing ? 'disabled' : ''} class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${selOpts || '<option value="">Add employees first</option>'}</select></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Date</label><input type="date" id="hrAttDate" value="${existing?.date || today}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Status</label><select id="hrAttStatus" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
          <option value="PRESENT" ${curSt === 'PRESENT' ? 'selected' : ''}>Present (Office)</option>
          <option value="FIELD_PORT" ${curSt === 'FIELD_PORT' ? 'selected' : ''}>Field / Port Duty</option>
          <option value="LATE" ${curSt === 'LATE' ? 'selected' : ''}>Late</option>
          <option value="HALF_DAY" ${curSt === 'HALF_DAY' ? 'selected' : ''}>Half Day</option>
          <option value="ABSENT" ${curSt === 'ABSENT' ? 'selected' : ''}>Absent</option>
          <option value="ON_LEAVE" ${curSt === 'ON_LEAVE' ? 'selected' : ''}>On Leave</option>
          <option value="HOLIDAY" ${curSt === 'HOLIDAY' ? 'selected' : ''}>Holiday</option>
        </select></div>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div><label class="block font-bold mb-1">Location</label><input id="hrAttLoc" value="${escapeHtml(existing?.location || existing?.portLocation || 'Addis Office')}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Check In</label><input type="time" id="hrAttIn" value="${existing?.checkIn ?? '08:30'}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Check Out</label><input type="time" id="hrAttOut" value="${existing?.checkOut ?? '17:30'}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Late (min)</label><input type="number" id="hrAttLate" min="0" value="${existing?.lateMinutes ?? 0}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
      </div>
      <div><label class="block font-bold mb-1">Notes</label><input id="hrAttNotes" value="${escapeHtml(existing?.notes || '')}" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="Optional remarks"></div>
    `;
  } else if (kind === 'leave') {
    const existing = hrModalEditId ? (cachedHrData.leaveRequests || []).find(x => x.id === hrModalEditId) : null;
    titleEl.textContent = existing ? `Edit Leave Request — ${existing.employeeName}` : 'New Leave Request';
    const today = (typeof getEthTodayClient === 'function' ? getEthTodayClient().dateStr : new Date().toISOString().slice(0, 10));
    const lvEmpOpts = (cachedHrData.employees || []).map(e => `<option value="${e.id}" data-name="${escapeHtml(e.fullName)}" ${existing && (existing.employeeId === e.id || existing.employeeName === e.fullName) ? 'selected' : ''}>${escapeHtml(e.employeeCode || 'EMP')} — ${escapeHtml(e.fullName)}</option>`).join('');
    const lvTypes = ['Annual Leave', 'Sick Leave', 'Maternity Leave', 'Paternity Leave', 'Marriage / Bereavement', 'Emergency Leave', 'Unpaid Leave'];
    fieldsEl.innerHTML = `
      <div><label class="block font-bold mb-1">Employee *</label><select id="hrLvEmp" onchange="onHrLeaveModalChange()" ${existing ? 'disabled' : ''} class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${lvEmpOpts || '<option value="">Add employees first</option>'}</select></div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Leave Type</label><select id="hrLvType" onchange="onHrLeaveModalChange()" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${lvTypes.map(t => `<option value="${t}" ${(existing?.leaveType || 'Annual Leave') === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div><label class="block font-bold mb-1">Total Days</label><input type="number" id="hrLvDays" value="${existing?.days ?? 1}" min="0.5" step="0.5" oninput="onHrLeaveModalChange(true)" class="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"></div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Start Date *</label><input type="date" id="hrLvStart" value="${existing?.startDate || today}" onchange="onHrLeaveModalChange()" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">End Date *</label><input type="date" id="hrLvEnd" value="${existing?.endDate || today}" onchange="onHrLeaveModalChange()" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
      </div>
      <div id="hrLvBalanceBox" class="px-3 py-2 rounded-lg bg-sky-50 border border-sky-200 text-xs text-slate-700"></div>
      <div><label class="block font-bold mb-1">Reason</label><textarea id="hrLvReason" rows="2" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="Reason for leave request...">${escapeHtml(existing?.reason || '')}</textarea></div>
    `;
    setTimeout(() => onHrLeaveModalChange(Boolean(existing)), 15);
  } else if (kind === 'payroll') {
    titleEl.textContent = 'Generate Payroll';
    const curMonth = new Date().toISOString().slice(0, 7);
    const jobOpts = '<option value="">-- Optional Job File Ref --</option>' + (currentJobs || []).map(j => `<option value="${j.fileRefNumber}">${j.fileRefNumber} — ${j.consignee?.name || j.customerName || ''}</option>`).join('');
    const officeStaff = (cachedHrData.employees || []).filter(e => (e.status || 'ACTIVE').toUpperCase() === 'ACTIVE' && (e.payType || 'SALARIED').toUpperCase() !== 'COMMISSION');
    const officeEmpOpts = officeStaff.map(e => `<option value="${e.id}" data-name="${escapeHtml(e.fullName)}">${escapeHtml(e.employeeCode || 'EMP')} — ${escapeHtml(e.fullName)} (${escapeHtml(e.bankAccount || 'No Acc')})</option>`).join('');
    fieldsEl.innerHTML = `
      <div class="flex border-b border-slate-200 gap-2 mb-3 text-xs overflow-x-auto">
        <button type="button" onclick="switchGenPayrollTab('batch')" id="genPayTabBtn-batch" class="px-3 py-2 font-bold border-b-2 border-[#0284c7] text-[#0284c7] cursor-pointer whitespace-nowrap">1. Monthly Batch (Office)</button>
        <button type="button" onclick="switchGenPayrollTab('office_ind')" id="genPayTabBtn-office_ind" class="px-3 py-2 font-semibold text-slate-500 hover:text-slate-800 cursor-pointer whitespace-nowrap">2. Individual Office Payroll</button>
        <button type="button" onclick="switchGenPayrollTab('individual')" id="genPayTabBtn-individual" class="px-3 py-2 font-semibold text-slate-500 hover:text-slate-800 cursor-pointer whitespace-nowrap">3. Container Commission</button>
      </div>

      <div id="genPayPane-batch" class="space-y-3">
        <div class="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-[11px] text-slate-600">
          <strong>Batch Formula:</strong> Gross (Base + Allowances + Approved OT + Approved Bonus) &minus; [ERCA Tax + 7% Pension + Advances/Loans/Absences] = <strong>Net Pay</strong> (+11% Employer Pension)
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
          <div><label class="block font-bold mb-1">Payroll Month</label><input type="month" id="hrPayMonth" value="${curMonth}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
          <div><label class="block font-bold mb-1">Extra Deductions (ETB)</label><input type="number" id="hrPayDed" value="0" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
          <button type="button" onclick="loadBatchPayrollPreview()" class="px-3 py-2 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold text-xs cursor-pointer">Load Live Preview</button>
        </div>
        <div id="hrPayPreviewContainer" class="text-[11px] text-slate-500 bg-white border border-slate-200 rounded-lg p-3">
          Click <strong>Load Live Preview</strong> to inspect every employee's salary, allowances, approved OT, absence deductions, tax &amp; pension before saving.
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div><label class="block font-bold mb-1">Paid From Account</label><select id="hrPayAcc" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"><option>Company Bank / Telebirr</option><option>Abmehut Telebirr</option><option>Office Cash Box</option></select></div>
          <div><label class="block font-bold mb-1">Run Status</label><select id="hrPayStatus" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white font-semibold"><option value="DRAFT">Save as DRAFT (Review First)</option><option value="POSTED" selected>POST &amp; Approve (Sync Finance)</option></select></div>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
          <label class="flex items-center gap-2 font-semibold text-emerald-900 cursor-pointer"><input type="checkbox" id="hrPaySync" checked class="w-4 h-4 accent-emerald-600"> Auto-post as WOCHI in Finance Ledger (when POSTED)</label>
          <label class="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer"><input type="checkbox" id="hrPayForceDup" class="w-3.5 h-3.5"> Allow duplicate month</label>
        </div>
      </div>

      <div id="genPayPane-office_ind" class="space-y-3 hidden">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div><label class="block font-bold mb-1">Office Employee *</label><select id="hrOffIndEmp" onchange="onSelectOfficePayEmployee()" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${officeEmpOpts || '<option value="">No salaried office staff</option>'}</select></div>
          <div><label class="block font-bold mb-1">Payroll Month</label><input type="month" id="hrOffIndMonth" value="${curMonth}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        </div>
        <div class="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-700 font-semibold">
          Employee Account: <span id="hrOffIndAccountInfo" class="text-[#0284c7]">Select an employee</span>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div><label class="block font-bold mb-1">Base Salary</label><input type="number" id="hrOffIndBase" value="0" oninput="recalcIndividualOfficePayroll()" class="w-full border border-slate-300 rounded-lg px-2.5 py-2"></div>
          <div><label class="block font-bold mb-1">Allowance</label><input type="number" id="hrOffIndAllow" value="0" oninput="recalcIndividualOfficePayroll()" class="w-full border border-slate-300 rounded-lg px-2.5 py-2"></div>
          <div><label class="block font-bold mb-1">OT / Bonus</label><input type="number" id="hrOffIndOtBonus" value="0" oninput="recalcIndividualOfficePayroll()" class="w-full border border-slate-300 rounded-lg px-2.5 py-2"></div>
          <div><label class="block font-bold mb-1">Extra Ded.</label><input type="number" id="hrOffIndDed" value="0" oninput="recalcIndividualOfficePayroll()" class="w-full border border-slate-300 rounded-lg px-2.5 py-2"></div>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] bg-white border border-slate-200 rounded-lg p-2.5">
          <div><span class="text-slate-400 block">Gross Pay</span><strong id="hrOffIndGross" class="text-slate-900">0.00 ETB</strong></div>
          <div><span class="text-slate-400 block">Income Tax</span><strong id="hrOffIndTax" class="text-rose-600">0.00 ETB</strong></div>
          <div><span class="text-slate-400 block">Emp Pen (7%)</span><strong id="hrOffIndPen7" class="text-rose-600">0.00 ETB</strong></div>
          <div><span class="text-slate-400 block">Co. Pen (11%)</span><strong id="hrOffIndPen11" class="text-slate-600">0.00 ETB</strong></div>
          <div><span class="text-slate-400 block">Net Pay</span><strong id="hrOffIndNet" class="text-emerald-700 font-extrabold">0.00 ETB</strong></div>
        </div>
        <div id="hrOffIndFormula" class="px-3 py-2 rounded-lg bg-sky-50 border border-sky-200 text-[11px] text-slate-700"></div>
        <div class="grid grid-cols-2 gap-2 items-center">
          <div><label class="block font-bold mb-1">Paid From Account</label><select id="hrOffIndAcc" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"><option>Company Bank / Telebirr</option><option>Abmehut Telebirr</option><option>Office Cash Box</option></select></div>
          <label class="flex items-center gap-2 font-semibold text-emerald-900 cursor-pointer pt-4"><input type="checkbox" id="hrOffIndSyncFin" checked class="w-4 h-4 accent-emerald-600"> Auto-post as WOCHI in Finance</label>
        </div>
      </div>

      <div id="genPayPane-individual" class="space-y-3 hidden">
        <div><label class="block font-bold mb-1">Employee / Port Agent *</label><select id="hrIndEmp" onchange="const opt=this.options[this.selectedIndex];if(opt&&document.getElementById('hrIndRate')){document.getElementById('hrIndRate').value=opt.dataset.rate||0;recalcCommissionTotal();}" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${empOptions || '<option value="">Add employees first</option>'}</select></div>
        <div class="grid grid-cols-2 gap-2">
          <div><label class="block font-bold mb-1">Payout Type</label><select id="hrIndType" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"><option value="COMMISSION">Container Commission</option><option value="SALARY_ADVANCE">Salary / Advance</option><option value="BONUS">Bonus / Allowance</option></select></div>
          <div><label class="block font-bold mb-1">File Ref No. (Optional)</label><select id="hrIndJobRef" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${jobOpts}</select></div>
        </div>
        <div class="grid grid-cols-3 gap-2">
          <div><label class="block font-bold mb-1">Containers</label><input type="number" id="hrIndContainers" value="1" min="0" oninput="recalcCommissionTotal()" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
          <div><label class="block font-bold mb-1">Rate / Cont. (ETB)</label><input type="number" id="hrIndRate" value="0" oninput="recalcCommissionTotal()" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
          <div><label class="block font-bold mb-1">Total Pay (ETB) *</label><input type="number" id="hrIndTotal" value="0" class="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold text-emerald-700"></div>
        </div>
        <div><label class="block font-bold mb-1">Paid From Account</label><select id="hrIndAcc" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"><option>Company Bank / Telebirr</option><option>Abmehut Telebirr</option><option>Office Cash Box</option></select></div>
        <div class="space-y-1.5 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 text-xs">
          <label class="flex items-center gap-2 font-semibold text-emerald-900 cursor-pointer"><input type="checkbox" id="hrIndSyncFin" checked class="w-4 h-4 accent-emerald-600"> Auto-post as WOCHI in Finance Ledger</label>
          <label class="flex items-center gap-2 font-semibold text-amber-900 cursor-pointer"><input type="checkbox" id="hrIndSyncJob" class="w-4 h-4 accent-amber-600"> Also add to Job File Disbursed Expenses (requires File Ref No.)</label>
        </div>
      </div>
    `;
    setTimeout(() => {
      onSelectOfficePayEmployee();
      const sel = document.getElementById('hrIndEmp');
      if (sel && sel.options[sel.selectedIndex]) {
        document.getElementById('hrIndRate').value = sel.options[sel.selectedIndex].dataset.rate || 0;
        recalcCommissionTotal();
      }
    }, 30);
  } else if (kind === 'payroll_individual') {
    titleEl.textContent = 'Pay Individual Salary / Container Commission';
    fieldsEl.innerHTML = `
      <div><label class="block font-bold mb-1">Employee / Port Agent *</label><select id="hrIndEmp" onchange="const opt=this.options[this.selectedIndex];if(opt&&document.getElementById('hrIndRate')){document.getElementById('hrIndRate').value=opt.dataset.rate||0;recalcCommissionTotal();}" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${empOptions || '<option value="">Add employees first</option>'}</select></div>
      <div class="grid grid-cols-2 gap-2">
        <div><label class="block font-bold mb-1">Payout Type</label><select id="hrIndType" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"><option value="COMMISSION">Container Commission</option><option value="SALARY_ADVANCE">Salary / Advance</option><option value="BONUS">Bonus / Allowance</option></select></div>
        <div><label class="block font-bold mb-1">Job File Ref (Optional)</label><input id="hrIndJobRef" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="e.g. NHD-2026-001"></div>
      </div>
      <div class="grid grid-cols-3 gap-2">
        <div><label class="block font-bold mb-1">Containers</label><input type="number" id="hrIndContainers" value="1" min="0" oninput="recalcCommissionTotal()" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Rate / Cont. (ETB)</label><input type="number" id="hrIndRate" value="0" oninput="recalcCommissionTotal()" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Total Pay (ETB) *</label><input type="number" id="hrIndTotal" value="0" class="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold text-emerald-700"></div>
      </div>
      <div><label class="block font-bold mb-1">Paid From Account</label><select id="hrIndAcc" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"><option>Company Bank / Telebirr</option><option>Abmehut Telebirr</option><option>Office Cash Box</option></select></div>
      <div class="space-y-1.5 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 text-xs">
        <label class="flex items-center gap-2 font-semibold text-emerald-900 cursor-pointer"><input type="checkbox" id="hrIndSyncFin" checked class="w-4 h-4 accent-emerald-600"> Auto-post as WOCHI in Finance Ledger</label>
        <label class="flex items-center gap-2 font-semibold text-amber-900 cursor-pointer"><input type="checkbox" id="hrIndSyncJob" class="w-4 h-4 accent-amber-600"> Also add to Job File Disbursed Expenses (requires Job Ref)</label>
      </div>
    `;
    setTimeout(() => {
      const sel = document.getElementById('hrIndEmp');
      if (sel && sel.options[sel.selectedIndex]) {
        document.getElementById('hrIndRate').value = sel.options[sel.selectedIndex].dataset.rate || 0;
        recalcCommissionTotal();
      }
    }, 30);
  } else if (kind === 'department') {
    const existing = hrModalEditId ? (cachedHrData.departments || []).find(x => x.id === hrModalEditId) : null;
    titleEl.textContent = existing ? `Edit Department — ${existing.name}` : 'New Department';
    const headOpts = `<option value="">-- Select Head --</option>` + (cachedHrData.employees || []).map(e => `<option value="${escapeHtml(e.fullName)}" ${existing?.headName === e.fullName ? 'selected' : ''}>${escapeHtml(e.fullName)} (${escapeHtml(e.roleTitle || 'Staff')})</option>`).join('');
    fieldsEl.innerHTML = `
      <div class="grid grid-cols-3 gap-3">
        <div class="col-span-2"><label class="block font-bold mb-1">Department Name *</label><input id="hrDepName" value="${escapeHtml(existing?.name || '')}" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="e.g. Djibouti Transit"></div>
        <div><label class="block font-bold mb-1">Code</label><input id="hrDepCode" value="${escapeHtml(existing?.code || '')}" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="e.g. DJB"></div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div><label class="block font-bold mb-1">Department Head</label><select id="hrDepHead" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${headOpts}</select></div>
        <div><label class="block font-bold mb-1">Branch / Location</label><input id="hrDepLoc" value="${escapeHtml(existing?.location || 'Addis Head Office')}" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="Addis / Mojo / Djibouti"></div>
      </div>
      <div><label class="block font-bold mb-1">Description</label><textarea id="hrDepDesc" rows="2" class="w-full border border-slate-300 rounded-lg px-3 py-2">${escapeHtml(existing?.description || '')}</textarea></div>
    `;
  } else if (kind === 'overtime') {
    const existing = hrModalEditId ? (cachedHrData.overtime || []).find(x => x.id === hrModalEditId) : null;
    titleEl.textContent = existing ? `Edit Overtime — ${existing.employeeName}` : 'Log Overtime (OT)';
    const today = (typeof getEthTodayClient === 'function' ? getEthTodayClient().dateStr : new Date().toISOString().slice(0, 10));
    const otEmpOpts = (cachedHrData.employees || []).map(e => `<option value="${e.id}" data-name="${escapeHtml(e.fullName)}" data-salary="${Number(e.basicSalary || 0)}" ${existing && (existing.employeeId === e.id || existing.employeeName === e.fullName) ? 'selected' : ''}>${escapeHtml(e.employeeCode || 'EMP')} — ${escapeHtml(e.fullName)}</option>`).join('');
    fieldsEl.innerHTML = `
      <div><label class="block font-bold mb-1">Employee *</label><select id="hrOtEmp" onchange="onHrOtCalcChange(true)" ${existing ? 'disabled' : ''} class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${otEmpOpts || '<option value="">Add employees first</option>'}</select></div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div><label class="block font-bold mb-1">Date</label><input type="date" id="hrOtDate" value="${existing?.date || today}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Hours *</label><input type="number" id="hrOtHours" value="${existing?.hours ?? 2}" min="0.5" step="0.5" oninput="onHrOtCalcChange(false)" class="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"></div>
        <div><label class="block font-bold mb-1">Hourly Rate (ETB)</label><input type="number" id="hrOtHourly" value="${existing?.hourlyRate ?? ''}" step="0.01" oninput="onHrOtCalcChange(false)" placeholder="Auto (Basic/176)" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Law Multiplier</label><select id="hrOtMult" onchange="onHrOtCalcChange(false)" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
          <option value="1.5" ${Number(existing?.multiplier || 1.5) === 1.5 ? 'selected' : ''}>Normal Day (1.5x)</option>
          <option value="1.75" ${Number(existing?.multiplier) === 1.75 ? 'selected' : ''}>Night OT (1.75x)</option>
          <option value="2" ${Number(existing?.multiplier) === 2 ? 'selected' : ''}>Rest Day / Sun (2.0x)</option>
          <option value="2.5" ${Number(existing?.multiplier) === 2.5 ? 'selected' : ''}>Public Holiday (2.5x)</option>
        </select></div>
      </div>
      <div id="hrOtPreviewBox" class="px-3 py-2.5 rounded-lg bg-sky-50 border border-sky-200 text-xs text-slate-800 font-semibold"></div>
      <div class="grid grid-cols-3 gap-3">
        <div><label class="block font-bold mb-1">Status</label><select id="hrOtStatus" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">
          <option value="PENDING" ${(existing?.status || 'PENDING') === 'PENDING' ? 'selected' : ''}>Pending Approval</option>
          <option value="APPROVED" ${existing?.status === 'APPROVED' ? 'selected' : ''}>Approved</option>
          <option value="REJECTED" ${existing?.status === 'REJECTED' ? 'selected' : ''}>Rejected</option>
        </select></div>
        <div class="col-span-2"><label class="block font-bold mb-1">Reason / Task</label><input id="hrOtReason" value="${escapeHtml(existing?.reason || '')}" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="e.g. Urgent Customs Declaration"></div>
      </div>
    `;
    setTimeout(() => onHrOtCalcChange(!existing), 15);
  } else if (kind === 'absence') {
    const existing = hrModalEditId ? (cachedHrData.absences || []).find(x => x.id === hrModalEditId) : null;
    titleEl.textContent = existing ? `Edit Absence — ${existing.employeeName}` : 'Record Absence';
    const today = (typeof getEthTodayClient === 'function' ? getEthTodayClient().dateStr : new Date().toISOString().slice(0, 10));
    const absEmpOpts = (cachedHrData.employees || []).map(e => `<option value="${e.id}" data-name="${escapeHtml(e.fullName)}" data-salary="${Number(e.basicSalary || 0)}" ${existing && (existing.employeeId === e.id || existing.employeeName === e.fullName) ? 'selected' : ''}>${escapeHtml(e.employeeCode || 'EMP')} — ${escapeHtml(e.fullName)}</option>`).join('');
    const absTypes = [
      ['UNEXCUSED', 'Unexcused'], ['SICK_UNPAID', 'Sick (Unpaid)'], ['UNPAID_LEAVE', 'Unpaid Leave'],
      ['PERSONAL', 'Personal'], ['LATE_PENALTY', 'Late Penalty'], ['EXCUSED', 'Excused']
    ];
    fieldsEl.innerHTML = `
      <div><label class="block font-bold mb-1">Employee *</label><select id="hrAbsEmp" onchange="onHrAbsCalcChange()" ${existing ? 'disabled' : ''} class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${absEmpOpts || '<option value="">Add employees first</option>'}</select></div>
      <div class="grid grid-cols-3 gap-3">
        <div><label class="block font-bold mb-1">Date *</label><input type="date" id="hrAbsDate" value="${existing?.date || today}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Type</label><select id="hrAbsType" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${absTypes.map(([v, l]) => `<option value="${v}" ${(existing?.absenceType || 'UNEXCUSED') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div><label class="block font-bold mb-1">Days</label><input type="number" id="hrAbsDays" value="${existing?.days ?? 1}" min="0.5" step="0.5" oninput="onHrAbsCalcChange()" class="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"></div>
      </div>
      <label class="flex items-center gap-2 bg-rose-50 border border-rose-200 rounded-lg p-2.5 text-xs font-semibold text-rose-900 cursor-pointer">
        <input type="checkbox" id="hrAbsDed" onchange="onHrAbsCalcChange()" ${existing ? (existing.deductible !== false ? 'checked' : '') : 'checked'} class="w-4 h-4 accent-rose-600">
        <span>Deduct from Salary (Monthly Batch Payroll)</span>
      </label>
      <div id="hrAbsPreviewBox" class="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 font-semibold"></div>
      <div><label class="block font-bold mb-1">Notes</label><input id="hrAbsReason" value="${escapeHtml(existing?.reason || '')}" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="Optional"></div>
    `;
    setTimeout(onHrAbsCalcChange, 15);
  } else if (kind === 'advance') {
    titleEl.textContent = 'Issue Staff Salary Advance';
    const today = new Date().toISOString().slice(0, 10);
    fieldsEl.innerHTML = `
      <div><label class="block font-bold mb-1">Employee *</label><select id="hrAdvEmp" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${empOptions || '<option value="">Add employees first</option>'}</select></div>
      <div class="grid grid-cols-3 gap-2">
        <div><label class="block font-bold mb-1">Date</label><input type="date" id="hrAdvDate" value="${today}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div><label class="block font-bold mb-1">Amount (ETB) *</label><input type="number" id="hrAdvAmt" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="5000"></div>
        <div><label class="block font-bold mb-1">Monthly Ded.</label><input type="number" id="hrAdvDed" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="2500"></div>
      </div>
      <div><label class="block font-bold mb-1">Paid From Account</label><select id="hrAdvAcc" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"><option>Company Bank / Telebirr</option><option>Abmehut Telebirr</option><option>Office Cash Box</option></select></div>
      <div class="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
        <input type="checkbox" id="hrAdvSync" checked class="w-4 h-4 accent-emerald-600">
        <label for="hrAdvSync" class="font-semibold text-emerald-900 cursor-pointer">Auto-post Advance as WOCHI in Finance Ledger</label>
      </div>
      <div><label class="block font-bold mb-1">Reason</label><input id="hrAdvReason" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="Optional"></div>
    `;
  } else if (kind === 'disciplinary') {
    titleEl.textContent = 'Add Disciplinary / Document Record';
    const today = new Date().toISOString().slice(0, 10);
    fieldsEl.innerHTML = `
      <div><label class="block font-bold mb-1">Employee *</label><select id="hrDiscEmp" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${empOptions || '<option value="">Add employees first</option>'}</select></div>
      <div class="grid grid-cols-3 gap-2">
        <div><label class="block font-bold mb-1">Type</label><select id="hrDiscType" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"><option value="WARNING">Warning</option><option value="SUSPENSION">Suspension</option><option value="APPRECIATION">Appreciation</option><option value="DOCUMENT">Employee Document</option></select></div>
        <div><label class="block font-bold mb-1">Severity</label><select id="hrDiscSev" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"><option value="VERBAL">Verbal</option><option value="WRITTEN">Written</option><option value="FINAL">Final</option></select></div>
        <div><label class="block font-bold mb-1">Date</label><input type="date" id="hrDiscDate" value="${today}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
      </div>
      <div><label class="block font-bold mb-1">Title *</label><input id="hrDiscTitle" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="e.g. Late Attendance Warning or ID Copy"></div>
      <div><label class="block font-bold mb-1">Action Taken / Notes</label><input id="hrDiscAction" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
    `;
  }

  document.getElementById('modalHrForm').classList.remove('hidden');
  refreshIcons();
}

async function submitHrForm() {
  const kind = document.getElementById('hrModalKind').value;
  if (kind === 'dehab_employee' && typeof saveDehabEmployee === 'function') {
    return saveDehabEmployee();
  }
  let url = '';
  let payload = {};

  if (kind === 'employee') {
    url = '/api/hr/employees';
    payload = {
      fullName: document.getElementById('hrEmpName').value.trim(),
      department: document.getElementById('hrEmpDept').value,
      roleTitle: document.getElementById('hrEmpRole').value.trim(),
      payType: document.getElementById('hrEmpPayType').value,
      commissionPerContainer: Number(document.getElementById('hrEmpCommRate').value || 0),
      grade: document.getElementById('hrEmpGrade').value.trim(),
      phone: document.getElementById('hrEmpPhone').value.trim(),
      basicSalary: Number(document.getElementById('hrEmpSalary').value || 0),
      monthlyAllowance: Number(document.getElementById('hrEmpAllowance').value || 0),
      bankAccount: document.getElementById('hrEmpBank').value.trim()
    };
  } else if (kind === 'contract') {
    const ctrSel = document.getElementById('hrCtrEmp');
    url = hrModalEditId ? `/api/hr/contracts/${hrModalEditId}` : '/api/hr/contracts';
    payload = {
      employeeId: ctrSel?.options[ctrSel.selectedIndex]?.dataset?.id || '',
      employeeName: (ctrSel?.value || '').trim(),
      contractType: document.getElementById('hrCtrType').value,
      salaryEtb: Number(document.getElementById('hrCtrSalary').value || 0),
      startDate: document.getElementById('hrCtrStart').value,
      endDate: document.getElementById('hrCtrEnd').value,
      probationDays: Number(document.getElementById('hrCtrProb')?.value ?? 60),
      status: document.getElementById('hrCtrStatus')?.value || 'ACTIVE',
      syncSalaryToEmployee: Boolean(document.getElementById('hrCtrSyncSal')?.checked),
      notes: (document.getElementById('hrCtrNotes')?.value || '').trim()
    };
  } else if (kind === 'grade') {
    url = hrModalEditId ? `/api/hr/grades/${hrModalEditId}` : '/api/hr/grades';
    payload = {
      code: document.getElementById('hrGrdCode').value.trim(),
      title: document.getElementById('hrGrdTitle').value.trim(),
      level: document.getElementById('hrGrdLevel')?.value?.trim() || '1',
      minSalary: Number(document.getElementById('hrGrdMin').value || 0),
      maxSalary: Number(document.getElementById('hrGrdMax').value || 0),
      annualLeaveDays: Number(document.getElementById('hrGrdLeave')?.value || 25),
      probationDays: Number(document.getElementById('hrGrdProb')?.value ?? 60),
      description: (document.getElementById('hrGrdDesc')?.value || '').trim()
    };
  } else if (kind === 'allowance') {
    url = hrModalEditId ? `/api/hr/allowances/${hrModalEditId}` : '/api/hr/allowances';
    payload = {
      code: (document.getElementById('hrAlwCode')?.value || '').trim(),
      name: document.getElementById('hrAlwName').value.trim(),
      calculationType: document.getElementById('hrAlwCalcType')?.value || 'FIXED',
      defaultAmount: Number(document.getElementById('hrAlwAmt').value || 0),
      frequency: document.getElementById('hrAlwFreq')?.value || 'MONTHLY',
      exemptLimitEtb: Number(document.getElementById('hrAlwExemptCap')?.value || 0),
      customerName: document.getElementById('hrAlwCustomer')?.value || '',
      departmentName: document.getElementById('hrAlwDept')?.value || '',
      employeeName: document.getElementById('hrAlwEmp')?.value || '',
      taxable: Boolean(document.getElementById('hrAlwTaxable')?.checked ?? true),
      description: (document.getElementById('hrAlwDesc')?.value || '').trim()
    };
  } else if (kind === 'attendance') {
    const sel = document.getElementById('hrAttEmp');
    url = hrModalEditId ? `/api/hr/attendance/${hrModalEditId}` : '/api/hr/attendance';
    payload = {
      employeeId: sel.value,
      employeeName: sel.options[sel.selectedIndex]?.dataset?.name || sel.value,
      date: document.getElementById('hrAttDate').value,
      status: document.getElementById('hrAttStatus').value,
      location: document.getElementById('hrAttLoc').value.trim(),
      checkIn: document.getElementById('hrAttIn').value,
      checkOut: document.getElementById('hrAttOut').value,
      lateMinutes: Number(document.getElementById('hrAttLate')?.value || 0),
      notes: (document.getElementById('hrAttNotes')?.value || '').trim()
    };
  } else if (kind === 'leave') {
    const sel = document.getElementById('hrLvEmp');
    url = hrModalEditId ? `/api/hr/leave/${hrModalEditId}` : '/api/hr/leave';
    payload = {
      employeeId: sel.value,
      employeeName: sel.options[sel.selectedIndex]?.dataset?.name || sel.value,
      leaveType: document.getElementById('hrLvType').value,
      days: Number(document.getElementById('hrLvDays').value || 1),
      startDate: document.getElementById('hrLvStart').value,
      endDate: document.getElementById('hrLvEnd').value,
      reason: document.getElementById('hrLvReason').value.trim()
    };
    if (payload.endDate && payload.startDate && payload.endDate < payload.startDate) {
      return alert('End Date must be on or after Start Date.');
    }
  } else if (kind === 'payroll') {
    url = '/api/hr/payroll';
    payload = {
      month: document.getElementById('hrPayMonth').value,
      deductionsEtb: Number(document.getElementById('hrPayDed').value || 0),
      accountSource: document.getElementById('hrPayAcc').value,
      status: document.getElementById('hrPayStatus')?.value || 'POSTED',
      syncToFinance: Boolean(document.getElementById('hrPaySync').checked),
      forceDuplicate: Boolean(document.getElementById('hrPayForceDup')?.checked)
    };
  } else if (kind === 'payroll_office_individual') {
    const sel = document.getElementById('hrOffIndEmp');
    const emp = sel ? (cachedHrData.employees || []).find(e => e.id === sel.value) : null;
    const base = Number(document.getElementById('hrOffIndBase')?.value || 0);
    const allow = Number(document.getElementById('hrOffIndAllow')?.value || 0);
    const otBonus = Number(document.getElementById('hrOffIndOtBonus')?.value || 0);
    const extraDed = Number(document.getElementById('hrOffIndDed')?.value || 0);
    const month = document.getElementById('hrOffIndMonth')?.value || new Date().toISOString().slice(0, 7);
    const gross = base + allow + otBonus;
    const tax = emp?.taxExempt ? 0 : Math.round(calcEthTaxClient(Math.max(0, base + otBonus)) * 100) / 100;
    const pen7 = emp?.pensionExempt ? 0 : Math.round(base * 0.07 * 100) / 100;
    const netPay = Math.max(0, Math.round((gross - tax - pen7 - extraDed) * 100) / 100);
    url = '/api/hr/payroll/individual';
    payload = {
      employeeId: sel?.value || '',
      employeeName: sel?.options[sel.selectedIndex]?.dataset?.name || emp?.fullName || '',
      payoutType: 'MONTHLY_SALARY',
      jobRef: month,
      containerCount: 1,
      ratePerContainer: netPay,
      totalPay: netPay,
      accountSource: document.getElementById('hrOffIndAcc')?.value || 'Company Bank / Telebirr',
      syncToFinance: Boolean(document.getElementById('hrOffIndSyncFin')?.checked),
      syncToJobExpenses: false,
      notes: `${month} · Base ${base}, Allow ${allow}, OT ${otBonus}, Tax -${tax}, 7%Pen -${pen7}, Ded -${extraDed} · Acc: ${emp?.bankAccount || '—'}`
    };
  } else if (kind === 'payroll_individual') {
    const sel = document.getElementById('hrIndEmp');
    url = '/api/hr/payroll/individual';
    payload = {
      employeeId: sel.value,
      employeeName: sel.options[sel.selectedIndex]?.dataset?.name || sel.value,
      payoutType: document.getElementById('hrIndType').value,
      jobRef: document.getElementById('hrIndJobRef').value.trim(),
      containerCount: Number(document.getElementById('hrIndContainers').value || 0),
      ratePerContainer: Number(document.getElementById('hrIndRate').value || 0),
      totalPay: Number(document.getElementById('hrIndTotal').value || 0),
      accountSource: document.getElementById('hrIndAcc').value,
      syncToFinance: Boolean(document.getElementById('hrIndSyncFin').checked),
      syncToJobExpenses: Boolean(document.getElementById('hrIndSyncJob').checked)
    };
  } else if (kind === 'department') {
    url = hrModalEditId ? `/api/hr/departments/${hrModalEditId}` : '/api/hr/departments';
    payload = {
      code: document.getElementById('hrDepCode')?.value?.trim() || '',
      name: document.getElementById('hrDepName').value.trim(),
      headName: document.getElementById('hrDepHead').value.trim(),
      location: document.getElementById('hrDepLoc')?.value?.trim() || 'Addis Head Office',
      description: document.getElementById('hrDepDesc').value.trim()
    };
  } else if (kind === 'overtime') {
    const sel = document.getElementById('hrOtEmp');
    url = hrModalEditId ? `/api/hr/overtime/${hrModalEditId}` : '/api/hr/overtime';
    payload = {
      employeeId: sel.value,
      employeeName: sel.options[sel.selectedIndex]?.dataset?.name || sel.value,
      date: document.getElementById('hrOtDate').value,
      hours: Number(document.getElementById('hrOtHours').value || 0),
      hourlyRate: Number(document.getElementById('hrOtHourly')?.value || 0),
      multiplier: Number(document.getElementById('hrOtMult').value || 1.5),
      status: document.getElementById('hrOtStatus')?.value || 'PENDING',
      reason: document.getElementById('hrOtReason').value.trim()
    };
  } else if (kind === 'absence') {
    const sel = document.getElementById('hrAbsEmp');
    url = hrModalEditId ? `/api/hr/absences/${hrModalEditId}` : '/api/hr/absences';
    payload = {
      employeeId: sel.value,
      employeeName: sel.options[sel.selectedIndex]?.dataset?.name || sel.value,
      date: document.getElementById('hrAbsDate').value,
      absenceType: document.getElementById('hrAbsType')?.value || 'UNEXCUSED',
      days: Number(document.getElementById('hrAbsDays').value || 1),
      deductible: Boolean(document.getElementById('hrAbsDed').checked),
      reason: document.getElementById('hrAbsReason').value.trim()
    };
  } else if (kind === 'advance') {
    const sel = document.getElementById('hrAdvEmp');
    url = '/api/hr/advances';
    payload = {
      employeeId: sel.value,
      employeeName: sel.options[sel.selectedIndex]?.dataset?.name || sel.value,
      date: document.getElementById('hrAdvDate').value,
      amountEtb: Number(document.getElementById('hrAdvAmt').value || 0),
      monthlyDeductionEtb: Number(document.getElementById('hrAdvDed').value || 0),
      accountSource: document.getElementById('hrAdvAcc').value,
      syncToFinance: Boolean(document.getElementById('hrAdvSync').checked),
      reason: document.getElementById('hrAdvReason').value.trim()
    };
  } else if (kind === 'disciplinary') {
    const sel = document.getElementById('hrDiscEmp');
    url = '/api/hr/disciplinary';
    payload = {
      employeeId: sel.value,
      employeeName: sel.options[sel.selectedIndex]?.dataset?.name || sel.value,
      recordType: document.getElementById('hrDiscType').value,
      severity: document.getElementById('hrDiscSev').value,
      incidentDate: document.getElementById('hrDiscDate').value,
      title: document.getElementById('hrDiscTitle').value.trim(),
      actionTaken: document.getElementById('hrDiscAction').value.trim()
    };
  }

  try {
    const method = (hrModalEditId && ['contract', 'grade', 'allowance', 'department', 'attendance', 'overtime', 'absence', 'leave'].includes(kind)) ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || 'Error saving HR record');
      return;
    }
    hrModalEditId = null;
    closeModal('modalHrForm');
    await loadHrData();
  } catch (err) {
    console.error(err);
    alert('Network error');
  }
}

// =============================================================================
// HR PHASE 2: OVERTIME, ABSENCES & LEAVE MANAGEMENT CONTROLLERS
// =============================================================================
let activeHrLeaveSubTab = 'requests';

function getFilteredHrOvertime() {
  const q = (document.getElementById('hrOtSearch')?.value || '').toLowerCase().trim();
  const m = document.getElementById('hrOtMonthFilter')?.value || '';
  const stF = (document.getElementById('hrOtStatusFilter')?.value || '').toUpperCase();
  return (cachedHrData.overtime || []).filter(o => {
    if (m && !String(o.date || '').startsWith(m)) return false;
    if (stF && (o.status || 'APPROVED').toUpperCase() !== stF) return false;
    if (!q) return true;
    return (o.employeeName || '').toLowerCase().includes(q) || (o.reason || '').toLowerCase().includes(q);
  });
}

function renderHrOvertimeTable() {
  const list = getFilteredHrOvertime();
  const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const totalHrs = list.reduce((s, o) => s + Number(o.hours || 0), 0);
  const approvedPay = list.filter(o => (o.status || 'APPROVED').toUpperCase() === 'APPROVED').reduce((s, o) => s + Number(o.otPayEtb || 0), 0);
  const pendingList = list.filter(o => (o.status || '').toUpperCase() === 'PENDING');
  const pendingPay = pendingList.reduce((s, o) => s + Number(o.otPayEtb || 0), 0);
  const uniqueStaff = new Set(list.map(o => o.employeeId || (o.employeeName || '').toLowerCase())).size;

  if (document.getElementById('otKpiHours')) document.getElementById('otKpiHours').textContent = totalHrs.toFixed(1);
  if (document.getElementById('otKpiApprovedPay')) document.getElementById('otKpiApprovedPay').textContent = `${fmt(approvedPay)} ETB`;
  if (document.getElementById('otKpiPending')) document.getElementById('otKpiPending').textContent = pendingList.length;
  if (document.getElementById('otKpiPendingSub')) document.getElementById('otKpiPendingSub').textContent = `${fmt(pendingPay)} ETB pending`;
  if (document.getElementById('otKpiStaffCount')) document.getElementById('otKpiStaffCount').textContent = uniqueStaff;

  const otHead = document.getElementById('hrOtHead');
  const otBody = document.getElementById('hrOtBody');
  if (!otHead || !otBody) return;
  otHead.innerHTML = `<tr>
    <th>Date</th><th>Employee</th><th class="text-center">Hours</th><th>Law Rate</th><th class="text-right">Hourly Rate</th><th class="text-right">OT Pay (ETB)</th><th>Reason</th><th class="text-center">Status</th><th class="text-right">Actions</th>
  </tr>`;
  const rateLabel = (m) => Number(m) === 1.75 ? 'Night (1.75x)' : (Number(m) === 2 ? 'Rest Day (2.0x)' : (Number(m) === 2.5 ? 'Holiday (2.5x)' : 'Normal (1.5x)'));
  otBody.innerHTML = list.length === 0
    ? `<tr><td colspan="9" class="py-8 text-center text-slate-400">No overtime records match your filter.</td></tr>`
    : list.map(ot => {
      const st = (ot.status || 'APPROVED').toUpperCase();
      const badgeCls = st === 'APPROVED' ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
        : st === 'REJECTED' ? 'bg-rose-50 border-rose-200 text-rose-700'
        : 'bg-amber-50 border-amber-300 text-amber-800';
      return `<tr class="hover:bg-slate-50">
        <td class="whitespace-nowrap">${escapeHtml(ot.date)}</td>
        <td class="font-bold text-slate-900">${escapeHtml(ot.employeeName)}</td>
        <td class="text-center font-bold">${ot.hours}h</td>
        <td>${rateLabel(ot.multiplier)}</td>
        <td class="text-right tabular-nums text-slate-600">${fmt(ot.hourlyRate)}</td>
        <td class="text-right font-bold text-[#0284c7] tabular-nums">${fmt(ot.otPayEtb)}</td>
        <td class="text-slate-600">${escapeHtml(ot.reason || '—')}</td>
        <td class="text-center"><span class="px-2 py-0.5 rounded border text-[10px] font-bold ${badgeCls}">${st}</span></td>
        <td class="text-right whitespace-nowrap space-x-1.5">
          ${st === 'PENDING' ? `<button type="button" onclick="updateOvertimeStatus('${ot.id}','APPROVED')" class="text-emerald-600 hover:underline font-bold cursor-pointer">Approve</button><button type="button" onclick="updateOvertimeStatus('${ot.id}','REJECTED')" class="text-amber-600 hover:underline font-bold cursor-pointer">Reject</button>` : ''}
          <button type="button" onclick="openHrModal('overtime','${ot.id}')" class="text-[#0284c7] hover:underline font-bold cursor-pointer">Edit</button>
          <button type="button" onclick="deleteHrItem('overtime','${ot.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button>
        </td>
      </tr>`;
    }).join('');
}

function onHrOtCalcChange(resetHourly = false) {
  const sel = document.getElementById('hrOtEmp');
  const hourlyInp = document.getElementById('hrOtHourly');
  const opt = sel?.options[sel.selectedIndex];
  const basic = Number(opt?.dataset?.salary || 0);
  if (resetHourly && hourlyInp) {
    hourlyInp.value = basic > 0 ? (basic / 176).toFixed(2) : '0';
  }
  const hrs = Number(document.getElementById('hrOtHours')?.value || 0);
  const mult = Number(document.getElementById('hrOtMult')?.value || 1.5);
  const hourly = Number(hourlyInp?.value || (basic > 0 ? basic / 176 : 0));
  const est = Math.round(hrs * hourly * mult * 100) / 100;
  const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const box = document.getElementById('hrOtPreviewBox');
  if (box) {
    box.innerHTML = `Basic Salary: <strong>${fmt(basic)} ETB</strong> · Calc: <strong>${hrs}h × ${fmt(hourly)} ETB/h × ${mult}x</strong> = <span class="text-[#0284c7] font-extrabold">${fmt(est)} ETB</span>`;
  }
}

async function updateOvertimeStatus(id, status) {
  try {
    let decisionNote = '';
    if (status === 'REJECTED') {
      const note = prompt('Optional rejection reason:');
      if (note === null) return;
      decisionNote = note;
    }
    const res = await fetch(`/api/hr/overtime/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, decisionNote })
    });
    if (res.ok) {
      showToast(`Overtime marked ${status}.`, status === 'APPROVED' ? 'success' : 'info');
      await loadHrData();
    }
  } catch (err) { console.error(err); }
}

function exportHrOvertimeCsv() {
  if (typeof downloadCsv !== 'function') return;
  const list = getFilteredHrOvertime();
  if (!list.length) return alert('No overtime records to export.');
  const headers = ['DATE', 'EMPLOYEE', 'HOURS', 'MULTIPLIER', 'HOURLY RATE (ETB)', 'OT PAY (ETB)', 'STATUS', 'REASON'];
  const rows = list.map(o => [o.date, o.employeeName, o.hours, o.multiplier, o.hourlyRate, o.otPayEtb, o.status || 'APPROVED', o.reason || '']);
  downloadCsv(`nohada_hr_overtime_${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
}

function getFilteredHrAbsences() {
  const q = (document.getElementById('hrAbsSearch')?.value || '').toLowerCase().trim();
  const m = document.getElementById('hrAbsMonthFilter')?.value || '';
  const typeF = (document.getElementById('hrAbsTypeFilter')?.value || '').toUpperCase();
  return (cachedHrData.absences || []).filter(a => {
    if (m && !String(a.date || '').startsWith(m)) return false;
    if (typeF && (a.absenceType || 'UNEXCUSED').toUpperCase() !== typeF) return false;
    if (!q) return true;
    return (a.employeeName || '').toLowerCase().includes(q) || (a.reason || '').toLowerCase().includes(q);
  });
}

function renderHrAbsencesTable() {
  const list = getFilteredHrAbsences();
  const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const totalDays = list.reduce((s, a) => s + Number(a.days || 0), 0);
  const unexcDays = list.filter(a => (a.absenceType || 'UNEXCUSED').toUpperCase() === 'UNEXCUSED').reduce((s, a) => s + Number(a.days || 0), 0);
  const dedDays = list.filter(a => a.deductible !== false).reduce((s, a) => s + Number(a.days || 0), 0);
  const dedEtb = list.reduce((s, a) => s + Number(a.deductionEtb || 0), 0);

  if (document.getElementById('absKpiTotalDays')) document.getElementById('absKpiTotalDays').textContent = totalDays;
  if (document.getElementById('absKpiUnexcused')) document.getElementById('absKpiUnexcused').textContent = unexcDays;
  if (document.getElementById('absKpiDedDays')) document.getElementById('absKpiDedDays').textContent = dedDays;
  if (document.getElementById('absKpiDedEtb')) document.getElementById('absKpiDedEtb').textContent = `${fmt(dedEtb)} ETB`;

  const absHead = document.getElementById('hrAbsHead');
  const absBody = document.getElementById('hrAbsBody');
  if (!absHead || !absBody) return;
  absHead.innerHTML = `<tr>
    <th>Date</th><th>Employee</th><th>Type</th><th class="text-center">Days</th><th class="text-center">Deductible</th><th class="text-right">Est. Deduction (ETB)</th><th class="text-center">Source</th><th>Notes</th><th class="text-right">Actions</th>
  </tr>`;
  absBody.innerHTML = list.length === 0
    ? `<tr><td colspan="9" class="py-8 text-center text-slate-400">No absence records match your filter.</td></tr>`
    : list.map(ab => {
      const src = (ab.source || 'MANUAL').toUpperCase();
      const srcCls = src === 'ATTENDANCE' ? 'bg-amber-50 border-amber-200 text-amber-800'
        : src === 'UNPAID_LEAVE' ? 'bg-sky-50 border-sky-200 text-[#0284c7]'
        : 'bg-slate-100 border-slate-200 text-slate-600';
      return `<tr class="hover:bg-slate-50">
        <td class="whitespace-nowrap">${escapeHtml(ab.date)}</td>
        <td class="font-bold text-slate-900">${escapeHtml(ab.employeeName)}</td>
        <td>${escapeHtml(ab.absenceType || 'UNEXCUSED')}</td>
        <td class="text-center font-bold">${ab.days}</td>
        <td class="text-center">${ab.deductible !== false ? '<span class="px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 font-bold text-[10px]">YES</span>' : '<span class="text-slate-400 font-semibold text-[10px]">No</span>'}</td>
        <td class="text-right font-bold tabular-nums ${ab.deductible !== false ? 'text-rose-700' : 'text-slate-400'}">${ab.deductible !== false ? fmt(ab.deductionEtb || 0) : '0.00'}</td>
        <td class="text-center"><span class="px-2 py-0.5 rounded border text-[10px] font-bold ${srcCls}">${src}</span></td>
        <td class="text-slate-600">${escapeHtml(ab.reason || '—')}</td>
        <td class="text-right whitespace-nowrap space-x-2">
          <button type="button" onclick="openHrModal('absence','${ab.id}')" class="text-[#0284c7] hover:underline font-bold cursor-pointer">Edit</button>
          <button type="button" onclick="deleteHrItem('absences','${ab.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button>
        </td>
      </tr>`;
    }).join('');
}

function onHrAbsCalcChange() {
  const sel = document.getElementById('hrAbsEmp');
  const opt = sel?.options[sel.selectedIndex];
  const basic = Number(opt?.dataset?.salary || 0);
  const days = Number(document.getElementById('hrAbsDays')?.value || 0);
  const ded = Boolean(document.getElementById('hrAbsDed')?.checked);
  const amt = ded ? Math.round(((basic / 30) * days) * 100) / 100 : 0;
  const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const box = document.getElementById('hrAbsPreviewBox');
  if (box) {
    box.innerHTML = ded
      ? `Formula: (${fmt(basic)} Basic ÷ 30) × ${days} day(s) = <strong class="text-rose-700">${fmt(amt)} ETB Deduction</strong>`
      : `Excused / Non-deductible: <strong>0.00 ETB</strong> deducted from payroll.`;
  }
}

function exportHrAbsencesCsv() {
  if (typeof downloadCsv !== 'function') return;
  const list = getFilteredHrAbsences();
  if (!list.length) return alert('No absence records to export.');
  const headers = ['DATE', 'EMPLOYEE', 'TYPE', 'DAYS', 'DEDUCTIBLE', 'EST. DEDUCTION (ETB)', 'SOURCE', 'NOTES'];
  const rows = list.map(a => [a.date, a.employeeName, a.absenceType || 'UNEXCUSED', a.days, a.deductible !== false ? 'YES' : 'NO', a.deductionEtb || 0, a.source || 'MANUAL', a.reason || '']);
  downloadCsv(`nohada_hr_absences_${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
}

function switchHrLeaveSubTab(tab) {
  activeHrLeaveSubTab = tab;
  document.getElementById('lvPane-requests')?.classList.toggle('hidden', tab !== 'requests');
  document.getElementById('lvPane-balances')?.classList.toggle('hidden', tab !== 'balances');
  const reqBtn = document.getElementById('lvSubTabBtn-requests');
  const balBtn = document.getElementById('lvSubTabBtn-balances');
  if (reqBtn) reqBtn.className = tab === 'requests' ? 'px-3.5 py-1.5 rounded-md bg-white text-[#0284c7] font-bold shadow-2xs cursor-pointer' : 'px-3.5 py-1.5 rounded-md text-slate-600 hover:text-slate-900 font-semibold cursor-pointer';
  if (balBtn) balBtn.className = tab === 'balances' ? 'px-3.5 py-1.5 rounded-md bg-white text-[#0284c7] font-bold shadow-2xs cursor-pointer' : 'px-3.5 py-1.5 rounded-md text-slate-600 hover:text-slate-900 font-semibold cursor-pointer';
  renderHrLeaveView();
}

function getFilteredHrLeaves() {
  const q = (document.getElementById('hrLvSearch')?.value || '').toLowerCase().trim();
  const stF = (document.getElementById('hrLvStatusFilter')?.value || '').toUpperCase();
  const typeF = (document.getElementById('hrLvTypeFilter')?.value || '').toLowerCase();
  return (cachedHrData.leaveRequests || []).filter(l => {
    if (stF && (l.status || 'PENDING').toUpperCase() !== stF) return false;
    if (typeF && (l.leaveType || '').toLowerCase() !== typeF) return false;
    if (!q) return true;
    return (l.employeeName || '').toLowerCase().includes(q) || (l.reason || '').toLowerCase().includes(q) || (l.leaveType || '').toLowerCase().includes(q);
  });
}

function renderHrLeaveView() {
  const all = cachedHrData.leaveRequests || [];
  const curMonth = (typeof getEthTodayClient === 'function' ? getEthTodayClient().dateStr : new Date().toISOString().slice(0, 10)).slice(0, 7);
  const pendingCnt = all.filter(l => (l.status || 'PENDING').toUpperCase() === 'PENDING').length;
  const approvedMonth = all.filter(l => (l.status || '').toUpperCase() === 'APPROVED' && String(l.startDate || '').startsWith(curMonth)).length;
  const rejectedCnt = all.filter(l => (l.status || '').toUpperCase() === 'REJECTED').length;

  if (document.getElementById('lvKpiPending')) document.getElementById('lvKpiPending').textContent = pendingCnt;
  if (document.getElementById('lvKpiApprovedMonth')) document.getElementById('lvKpiApprovedMonth').textContent = approvedMonth;
  if (document.getElementById('lvKpiOnLeaveToday')) document.getElementById('lvKpiOnLeaveToday').textContent = cachedHrData.overview?.onLeaveToday || 0;
  if (document.getElementById('lvKpiRejected')) document.getElementById('lvKpiRejected').textContent = rejectedCnt;

  // Sub-tab 1: Requests
  const lvHead = document.getElementById('hrLeaveHead');
  const lvBody = document.getElementById('hrLeaveBody');
  if (lvHead && lvBody) {
    const list = getFilteredHrLeaves();
    lvHead.innerHTML = `<tr>
      <th>Employee</th><th>Leave Type</th><th>Dates</th><th class="text-center">Days</th><th>Reason / Decision</th><th class="text-center">Status</th><th class="text-right">Actions</th>
    </tr>`;
    lvBody.innerHTML = list.length === 0
      ? `<tr><td colspan="7" class="py-8 text-center text-slate-400">No leave requests match your filter.</td></tr>`
      : list.map(l => {
        const st = (l.status || 'PENDING').toUpperCase();
        const badgeCls = st === 'APPROVED' ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
          : st === 'REJECTED' ? 'bg-rose-50 border-rose-200 text-rose-700'
          : 'bg-amber-50 border-amber-300 text-amber-800';
        const isUnpaid = String(l.leaveType || '').toLowerCase().includes('unpaid');
        return `<tr class="hover:bg-slate-50">
          <td class="font-bold text-slate-900">${escapeHtml(l.employeeName)}</td>
          <td>${escapeHtml(l.leaveType)}${isUnpaid ? ' <span class="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 text-[9px] font-bold">UNPAID</span>' : ''}</td>
          <td class="whitespace-nowrap">${escapeHtml(l.startDate)} → ${escapeHtml(l.endDate || l.startDate)}</td>
          <td class="text-center font-bold">${l.days}d</td>
          <td class="text-slate-600">${escapeHtml(l.reason || '—')}${l.decisionNote ? `<div class="text-[10px] text-rose-600 font-semibold mt-0.5">Note: ${escapeHtml(l.decisionNote)}</div>` : ''}</td>
          <td class="text-center"><span class="px-2 py-0.5 rounded border text-[10px] font-bold ${badgeCls}">${st}</span></td>
          <td class="text-right whitespace-nowrap space-x-1.5">
            ${st === 'PENDING' ? `<button type="button" onclick="updateLeaveStatus('${l.id}','APPROVED')" class="text-emerald-600 hover:underline font-bold cursor-pointer">Approve</button><button type="button" onclick="updateLeaveStatus('${l.id}','REJECTED')" class="text-amber-600 hover:underline font-bold cursor-pointer">Reject</button>` : ''}
            <button type="button" onclick="openHrModal('leave','${l.id}')" class="text-[#0284c7] hover:underline font-bold cursor-pointer">Edit</button>
            <button type="button" onclick="printHrLeaveSlip('${l.id}')" class="text-slate-600 hover:underline font-bold cursor-pointer">Print</button>
            <button type="button" onclick="deleteHrItem('leave','${l.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button>
          </td>
        </tr>`;
      }).join('');
  }

  // Sub-tab 2: Employee Leave Balances
  const balHead = document.getElementById('hrLeaveBalHead');
  const balBody = document.getElementById('hrLeaveBalBody');
  if (balHead && balBody) {
    const q = (document.getElementById('hrLvBalSearch')?.value || '').toLowerCase().trim();
    const balances = (cachedHrData.leaveBalances || []).filter(b => !q || (b.fullName || '').toLowerCase().includes(q) || (b.employeeCode || '').toLowerCase().includes(q) || (b.department || '').toLowerCase().includes(q));
    balHead.innerHTML = `<tr>
      <th>Code</th><th>Employee</th><th>Department</th><th class="text-center">Annual Entitled</th><th class="text-center">Used (Approved)</th><th class="text-center">Pending</th><th class="text-center">Remaining</th><th class="text-right">Action</th>
    </tr>`;
    balBody.innerHTML = balances.length === 0
      ? `<tr><td colspan="8" class="py-8 text-center text-slate-400">No employees found.</td></tr>`
      : balances.map(b => `<tr class="hover:bg-slate-50">
        <td class="font-mono font-bold text-[#0284c7]">${escapeHtml(b.employeeCode || 'EMP')}</td>
        <td class="font-bold text-slate-900">${escapeHtml(b.fullName)}</td>
        <td class="text-slate-600">${escapeHtml(b.department || '—')}</td>
        <td class="text-center font-semibold">${b.entitledDays}d</td>
        <td class="text-center font-bold text-slate-700">${b.usedDays}d</td>
        <td class="text-center font-bold text-amber-600">${b.pendingDays}d</td>
        <td class="text-center"><span class="px-2 py-0.5 rounded border text-[10px] font-bold ${b.remainingDays > 5 ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700'}">${b.remainingDays}d left</span></td>
        <td class="text-right"><button type="button" onclick="openLeaveForEmployee('${b.employeeId}')" class="text-[#0284c7] hover:underline font-bold cursor-pointer">+ Request Leave</button></td>
      </tr>`).join('');
  }
}

function openLeaveForEmployee(empId) {
  openHrModal('leave', null);
  setTimeout(() => {
    const sel = document.getElementById('hrLvEmp');
    if (sel) sel.value = empId;
    onHrLeaveModalChange(false);
  }, 20);
}

function onHrLeaveModalChange(keepDays = false) {
  const sel = document.getElementById('hrLvEmp');
  const empId = sel?.value || '';
  const type = document.getElementById('hrLvType')?.value || 'Annual Leave';
  const start = document.getElementById('hrLvStart')?.value;
  const end = document.getElementById('hrLvEnd')?.value;
  const daysInp = document.getElementById('hrLvDays');
  if (!keepDays && start && end && daysInp && end >= start) {
    const d1 = new Date(start + 'T00:00:00');
    const d2 = new Date(end + 'T00:00:00');
    daysInp.value = Math.max(1, Math.round((d2 - d1) / 86400000) + 1);
  }
  const reqDays = Number(daysInp?.value || 0);
  const box = document.getElementById('hrLvBalanceBox');
  if (!box) return;
  const bal = (cachedHrData.leaveBalances || []).find(b => b.employeeId === empId);
  const isUnpaid = type.toLowerCase().includes('unpaid');
  const isAnnual = type.toLowerCase().includes('annual');
  if (isUnpaid) {
    box.className = 'px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 font-semibold';
    box.innerHTML = `⚠️ Approving <strong>Unpaid Leave</strong> will automatically create a deductible record in <strong>Absence Tracking</strong> for Monthly Batch Payroll.`;
  } else if (isAnnual && bal) {
    const over = reqDays > bal.remainingDays;
    box.className = over
      ? 'px-3 py-2 rounded-lg bg-amber-50 border border-amber-300 text-xs text-amber-900 font-semibold'
      : 'px-3 py-2 rounded-lg bg-sky-50 border border-sky-200 text-xs text-slate-700 font-semibold';
    box.innerHTML = `Annual Leave Balance: <strong>${bal.remainingDays}d remaining</strong> (Entitled: ${bal.entitledDays}d · Used: ${bal.usedDays}d · Pending: ${bal.pendingDays}d)${over ? ' · ⚠️ Requested days exceed remaining balance!' : ''}`;
  } else {
    box.className = 'px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600';
    box.innerHTML = `Upon approval, <strong>ON_LEAVE</strong> records will automatically sync to Attendance for ${reqDays} day(s).`;
  }
}

function printHrLeaveSlip(id) {
  const lv = (cachedHrData.leaveRequests || []).find(x => x.id === id);
  if (!lv) return;
  const bal = (cachedHrData.leaveBalances || []).find(b => (lv.employeeId && b.employeeId === lv.employeeId) || (b.fullName || '').toLowerCase() === (lv.employeeName || '').toLowerCase());
  const win = window.open('', '_blank', 'width=800,height=900');
  if (!win) return alert('Allow pop-ups to print leave slip.');
  win.document.write(`<!DOCTYPE html><html><head><title>Leave Approval Slip — ${escapeHtml(lv.employeeName)}</title>
    <style>body{font-family:Arial,sans-serif;color:#0f172a;padding:36px;max-width:720px;margin:0 auto;font-size:13px;line-height:1.6;}
    .hdr{border-bottom:3px solid #0284c7;padding-bottom:10px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:flex-end;}
    h1{color:#0284c7;margin:0;font-size:20px;} .box{border:1px solid #cbd5e1;border-radius:8px;padding:14px 18px;background:#f8fafc;margin:16px 0;}
    .sig{display:flex;justify-content:space-between;margin-top:64px;} .sig div{width:30%;border-top:1px solid #334155;padding-top:6px;text-align:center;font-size:11px;}</style></head><body>
    <div class="hdr"><div><h1>NOHADA TRADING PLC</h1><div style="color:#475569;font-size:12px;">Official Leave Request &amp; Approval Form</div></div>
    <div style="text-align:right;font-size:12px;"><strong>Status: ${escapeHtml(lv.status || 'PENDING')}</strong><br>Date: ${escapeHtml(lv.decisionDate || lv.startDate || '')}</div></div>
    <div class="box">
      <strong>Employee:</strong> ${escapeHtml(lv.employeeName)} ${bal?.employeeCode ? `(${escapeHtml(bal.employeeCode)})` : ''}<br>
      <strong>Department:</strong> ${escapeHtml(bal?.department || '—')}<br>
      <strong>Leave Type:</strong> ${escapeHtml(lv.leaveType)}<br>
      <strong>Period:</strong> ${escapeHtml(lv.startDate)} to ${escapeHtml(lv.endDate || lv.startDate)} (<strong>${lv.days} day(s)</strong>)<br>
      <strong>Reason:</strong> ${escapeHtml(lv.reason || '—')}<br>
      ${bal ? `<strong>Annual Leave Remaining:</strong> ${bal.remainingDays} / ${bal.entitledDays} days<br>` : ''}
      ${lv.decisionNote ? `<strong>Decision Note:</strong> ${escapeHtml(lv.decisionNote)}` : ''}
    </div>
    <div class="sig"><div>Employee Signature</div><div>HR Officer Signature</div><div>General Manager Approval</div></div>
    <script>setTimeout(()=>window.print(),300);</script></body></html>`);
  win.document.close();
}

function exportHrLeaveCsv() {
  if (typeof downloadCsv !== 'function') return;
  if (activeHrLeaveSubTab === 'balances') {
    const list = cachedHrData.leaveBalances || [];
    if (!list.length) return alert('No leave balances to export.');
    const headers = ['CODE', 'EMPLOYEE', 'DEPARTMENT', 'ENTITLED DAYS', 'USED DAYS', 'PENDING DAYS', 'REMAINING DAYS'];
    const rows = list.map(b => [b.employeeCode, b.fullName, b.department, b.entitledDays, b.usedDays, b.pendingDays, b.remainingDays]);
    return downloadCsv(`nohada_hr_leave_balances_${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
  }
  const list = getFilteredHrLeaves();
  if (!list.length) return alert('No leave requests to export.');
  const headers = ['EMPLOYEE', 'LEAVE TYPE', 'START DATE', 'END DATE', 'DAYS', 'STATUS', 'REASON', 'DECISION NOTE'];
  const rows = list.map(l => [l.employeeName, l.leaveType, l.startDate, l.endDate || l.startDate, l.days, l.status, l.reason || '', l.decisionNote || '']);
  downloadCsv(`nohada_hr_leaves_${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
}

async function updateLeaveStatus(id, status) {
  try {
    let decisionNote = '';
    if (status === 'REJECTED') {
      const note = prompt('Rejection reason (optional):');
      if (note === null) return;
      decisionNote = note;
    }
    const res = await fetch(`/api/hr/leave/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, decisionNote })
    });
    if (res.ok) {
      showToast(status === 'APPROVED' ? '✅ Leave approved & synced to Attendance!' : 'Leave request rejected.', status === 'APPROVED' ? 'success' : 'info');
      await loadHrData();
    }
  } catch (err) {
    console.error(err);
  }
}

async function deleteHrItem(type, id) {
  if (!confirm('Delete this record?')) return;
  try {
    const res = await fetch(`/api/hr/${type}/${id}`, { method: 'DELETE' });
    if (res.ok) await loadHrData();
  } catch (err) {
    console.error(err);
  }
}

// =============================================================================
// PAYROLL DASHBOARD, LIVE PREVIEW, DRAFT POSTING & VOUCHERS
// =============================================================================
function renderHrPayrollViews() {
  const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const runs = cachedHrData.payrollRuns || [];
  const inds = cachedHrData.individualPayouts || [];
  const latest = runs[0];

  if (document.getElementById('payKpiNet')) document.getElementById('payKpiNet').textContent = `${fmt(latest?.totalNetPay || 0)} ETB`;
  if (document.getElementById('payKpiNetSub')) document.getElementById('payKpiNetSub').textContent = latest ? `${latest.month} · ${latest.employeeCount || 0} staff` : 'No runs yet';
  const latestTaxPen = latest ? (Number(latest.totalIncomeTax || 0) + Number(latest.totalEmpPension || 0) + Number(latest.totalEmployerPension || 0)) : 0;
  if (document.getElementById('payKpiTaxPen')) document.getElementById('payKpiTaxPen').textContent = `${fmt(latestTaxPen)} ETB`;
  const indTotal = inds.reduce((s, p) => s + Number(p.totalPay ?? p.amountEtb ?? 0), 0);
  if (document.getElementById('payKpiIndComm')) document.getElementById('payKpiIndComm').textContent = `${fmt(indTotal)} ETB`;
  if (document.getElementById('payKpiIndSub')) document.getElementById('payKpiIndSub').textContent = `${inds.length} payout(s)`;
  const advBal = (cachedHrData.advances || []).filter(a => a.status === 'ACTIVE').reduce((s, a) => s + Number(a.remainingBalanceEtb || 0), 0);
  const loanBal = (cachedHrData.loans || []).filter(l => l.status === 'ACTIVE').reduce((s, l) => s + Number(l.remainingBalance || 0), 0);
  if (document.getElementById('payKpiAdvLoan')) document.getElementById('payKpiAdvLoan').textContent = `${fmt(advBal + loanBal)} ETB`;

  const pbHead = document.getElementById('hrPayBatchHead');
  const pbBody = document.getElementById('hrPayBatchBody');
  if (pbHead && pbBody) {
    const q = (document.getElementById('hrPaySearch')?.value || '').toLowerCase().trim();
    const mF = document.getElementById('hrPayMonthFilter')?.value || '';
    const list = runs.filter(r => {
      if (mF && r.month !== mF) return false;
      if (!q) return true;
      return (r.payrollNumber || r.id || '').toLowerCase().includes(q) || (r.month || '').toLowerCase().includes(q) || (r.notes || '').toLowerCase().includes(q);
    });
    pbHead.innerHTML = `<tr>
      <th>Payroll #</th><th>Period</th><th class="text-center">Staff</th><th class="text-right">Total Gross</th><th class="text-right">Deductions</th><th class="text-right">Net Pay</th><th class="text-right">Co. Pen (11%)</th><th class="text-center">Status</th><th class="text-right">Actions</th>
    </tr>`;
    pbBody.innerHTML = list.length === 0
      ? `<tr><td colspan="9" class="py-8 text-center text-slate-400">No batch payroll runs found. Click "Generate Payroll" to preview &amp; create one.</td></tr>`
      : list.map(r => {
        const rSt = (r.status || (r.syncedToFinance ? 'POSTED' : 'DRAFT')).toUpperCase();
        const isPosted = rSt === 'POSTED';
        return `<tr class="hover:bg-slate-50">
          <td class="font-bold text-[#0284c7] font-mono">${escapeHtml(r.payrollNumber || r.id)}</td>
          <td class="font-semibold text-slate-800">${escapeHtml(r.month)}<div class="text-[10px] text-slate-400">${escapeHtml(r.runDate || '')}</div></td>
          <td class="text-center font-bold">${r.employeeCount}</td>
          <td class="text-right tabular-nums">${fmt(r.totalGross ?? (Number(r.totalBasic) + Number(r.totalAllowances)))}</td>
          <td class="text-right text-rose-600 tabular-nums">${fmt(r.deductionsEtb)}</td>
          <td class="text-right font-extrabold text-emerald-700 tabular-nums">${fmt(r.totalNetPay)}</td>
          <td class="text-right text-slate-600 tabular-nums">${fmt(r.totalEmployerPension || 0)}</td>
          <td class="text-center"><span class="px-2 py-0.5 rounded border text-[10px] font-bold ${isPosted ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-amber-50 border-amber-300 text-amber-800'}">${rSt}</span></td>
          <td class="text-right whitespace-nowrap space-x-1">
            <button type="button" onclick="openPayrollRunDetailModal('${r.id}')" class="px-2 py-1 rounded bg-sky-50 border border-sky-200 text-[#0284c7] hover:bg-sky-100 text-[10px] font-bold cursor-pointer">Payslips</button>
            ${!isPosted ? `<button type="button" onclick="postDraftPayrollRun('${r.id}')" class="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer">Post</button>` : ''}
            <button type="button" onclick="exportPayrollBankCsv('${r.id}')" class="px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[10px] font-bold cursor-pointer">Bank CSV</button>
            <button type="button" onclick="printDehabPayrollSheet('${r.id}')" class="px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[10px] font-bold cursor-pointer">Print</button>
            <button type="button" onclick="deleteHrItem('payroll','${r.id}')" class="px-2 py-1 text-rose-500 hover:underline text-[10px] font-bold cursor-pointer">Delete</button>
          </td>
        </tr>`;
      }).join('');
  }

  const piHead = document.getElementById('hrPayIndHead');
  const piBody = document.getElementById('hrPayIndBody');
  if (piHead && piBody) {
    piHead.innerHTML = `<tr>
      <th>Date</th><th>Employee</th><th>Type / Job Ref</th><th class="text-center">Details</th><th class="text-right">Total Paid (ETB)</th><th class="text-center">Sync</th><th class="text-right">Actions</th>
    </tr>`;
    piBody.innerHTML = inds.length === 0
      ? `<tr><td colspan="7" class="py-8 text-center text-slate-400">No individual or container commission payouts yet.</td></tr>`
      : inds.map(p => `<tr class="hover:bg-slate-50">
        <td class="whitespace-nowrap text-slate-600">${escapeHtml(p.payDate || p.date)}</td>
        <td class="font-bold text-slate-900">${escapeHtml(p.employeeName)}</td>
        <td><span class="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-bold text-[10px]">${escapeHtml(p.payoutType)}</span> ${p.jobRef ? `· <span class="font-bold text-[#0284c7]">${escapeHtml(p.jobRef)}</span>` : ''}</td>
        <td class="text-center text-xs">${p.payoutType === 'COMMISSION' ? `${p.containerCount} × ${fmt(p.ratePerContainer)}` : escapeHtml(p.notes || '—')}</td>
        <td class="text-right font-extrabold text-emerald-700 tabular-nums">${fmt(p.totalPay ?? p.amountEtb)} ETB</td>
        <td class="text-center space-x-1">${p.syncedToFinance ? '<span class="badge-pill badge-paid">WOCHI</span>' : ''}${(p.syncedToJobExpense || p.syncedToJobExpenses) ? '<span class="badge-pill badge-paid">JOB EXP</span>' : ''}</td>
        <td class="text-right whitespace-nowrap space-x-2">
          <button type="button" onclick="printIndividualPayoutVoucher('${p.id}')" class="text-[#0284c7] hover:underline font-bold cursor-pointer">Print</button>
          <button type="button" onclick="deleteIndividualPayout('${p.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button>
        </td>
      </tr>`).join('');
  }
}

async function loadBatchPayrollPreview() {
  const month = document.getElementById('hrPayMonth')?.value || new Date().toISOString().slice(0, 7);
  const box = document.getElementById('hrPayPreviewContainer');
  if (!box) return;
  box.innerHTML = `<div class="text-slate-500">Calculating payroll preview for <strong>${escapeHtml(month)}</strong>...</div>`;
  try {
    const res = await fetch('/api/hr/payroll/preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ month })
    });
    const data = await res.json();
    if (!res.ok) return box.innerHTML = `<div class="text-rose-600 font-bold">${escapeHtml(data.error || 'Preview failed')}</div>`;
    const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const t = data.totals || {};
    const items = data.items || [];
    const dupWarn = data.duplicateExists
      ? `<div class="mb-2 px-2.5 py-1.5 rounded bg-amber-50 border border-amber-300 text-amber-900 font-bold">⚠️ A payroll run already exists for ${escapeHtml(month)}. Tick "Allow duplicate month" or delete the existing run first.</div>`
      : '';
    box.innerHTML = `
      ${dupWarn}
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2 text-[11px] bg-sky-50 border border-sky-200 rounded p-2">
        <div>Staff: <strong>${t.employeeCount || 0}</strong></div>
        <div>Gross: <strong>${fmt(t.totalGross)}</strong></div>
        <div>Tax + 7% Pen: <strong class="text-rose-700">${fmt((t.totalIncomeTax || 0) + (t.totalEmpPension || 0))}</strong></div>
        <div>Net Pay: <strong class="text-emerald-700">${fmt(t.totalNetPay)} ETB</strong></div>
      </div>
      <div class="max-h-48 overflow-y-auto border border-slate-200 rounded">
        <table class="w-full text-[10.5px] border-collapse">
          <thead class="bg-slate-100 sticky top-0"><tr><th class="p-1.5 text-left">Employee</th><th class="p-1.5 text-right">Basic+Allow</th><th class="p-1.5 text-right">OT+Bon</th><th class="p-1.5 text-right">Tax+7%</th><th class="p-1.5 text-right">Abs/Adv</th><th class="p-1.5 text-right">Net</th></tr></thead>
          <tbody class="divide-y divide-slate-100">
            ${items.length === 0 ? '<tr><td colspan="6" class="p-3 text-center text-slate-400">No active salaried employees.</td></tr>' : items.map(i => `<tr>
              <td class="p-1.5 font-semibold">${escapeHtml(i.fullName)}</td>
              <td class="p-1.5 text-right">${fmt(i.basicSalary + i.allowance)}</td>
              <td class="p-1.5 text-right">${fmt((i.overtimePay || 0) + (i.bonusPay || 0))}</td>
              <td class="p-1.5 text-right text-rose-600">${fmt(i.incomeTax + i.empPension7)}</td>
              <td class="p-1.5 text-right text-rose-600">${fmt((i.absenceDed || 0) + (i.advanceAndLoanDed || 0))}</td>
              <td class="p-1.5 text-right font-bold text-emerald-700">${fmt(i.netPay)}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  } catch (err) {
    box.innerHTML = `<div class="text-rose-600">Preview error: ${escapeHtml(err.message)}</div>`;
  }
}

async function postDraftPayrollRun(id) {
  if (!confirm('Post this draft payroll run? Advances/loans will be deducted and Net Pay posted as WOCHI to Finance Ledger.')) return;
  try {
    const res = await fetch(`/api/hr/payroll/${id}/post`, { method: 'PUT' });
    const data = await res.json();
    if (!res.ok) return alert(data.error || 'Failed to post payroll run');
    showToast('✅ Payroll posted to Finance Ledger!', 'success');
    await loadHrData();
  } catch (err) { alert('Error: ' + err.message); }
}

async function deleteIndividualPayout(id) {
  if (!confirm('Delete this payout record (and its linked WOCHI entry if synced)?')) return;
  try {
    const res = await fetch(`/api/hr/payroll/individual/${id}`, { method: 'DELETE' });
    if (res.ok) { showToast('Payout deleted.', 'info'); await loadHrData(); }
  } catch (err) { console.error(err); }
}

function printIndividualPayoutVoucher(id) {
  const p = (cachedHrData.individualPayouts || []).find(x => x.id === id);
  if (!p) return;
  const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const win = window.open('', '_blank', 'width=760,height=650');
  if (!win) return alert('Allow pop-ups to print voucher.');
  win.document.write(`<!DOCTYPE html><html><head><title>Payout Voucher — ${escapeHtml(p.employeeName)}</title>
    <style>body{font-family:Arial,sans-serif;padding:34px;color:#0f172a;max-width:680px;margin:0 auto;font-size:13px;line-height:1.6;}
    .hdr{border-bottom:3px solid #0284c7;padding-bottom:10px;margin-bottom:18px;display:flex;justify-content:space-between;}
    .box{border:1px solid #cbd5e1;border-radius:8px;padding:14px 18px;background:#f8fafc;}
    .sig{display:flex;justify-content:space-between;margin-top:60px;} .sig div{width:38%;border-top:1px solid #334155;padding-top:6px;text-align:center;font-size:11px;}</style></head><body>
    <div class="hdr"><div><h2 style="color:#0284c7;margin:0;">NOHADA TRADING PLC</h2><div style="font-size:12px;color:#475569;">Payment / Commission Voucher</div></div>
    <div style="text-align:right;font-size:12px;">Date: ${escapeHtml(p.payDate || p.date)}<br>Ref: ${escapeHtml(p.id)}</div></div>
    <div class="box">
      <strong>Paid To:</strong> ${escapeHtml(p.employeeName)}<br>
      <strong>Type:</strong> ${escapeHtml(p.payoutType)} ${p.jobRef ? `(${escapeHtml(p.jobRef)})` : ''}<br>
      <strong>Details:</strong> ${p.payoutType === 'COMMISSION' ? `${p.containerCount} container(s) × ${fmt(p.ratePerContainer)} ETB` : escapeHtml(p.notes || '—')}<br>
      <strong>Account Source:</strong> ${escapeHtml(p.accountSource || '—')}<br>
      <div style="font-size:16px;font-weight:bold;color:#065f46;margin-top:10px;">Total Paid: ${fmt(p.totalPay ?? p.amountEtb)} ETB</div>
    </div>
    <div class="sig"><div>Prepared / Paid By</div><div>Received By (${escapeHtml(p.employeeName)})</div></div>
    <script>setTimeout(()=>window.print(),300);</script></body></html>`);
  win.document.close();
}

// =============================================================================
// EMPLOYEE SELF-SERVICE PORTAL (My Attendance, Leave Requests & Payslips)
// =============================================================================
let myPortalCache = null;

async function loadMyPortalView() {
  if (!currentStaffUser) return;
  const monthInp = document.getElementById('myPortalMonthInput');
  const defaultMonth = (typeof getEthTodayClient === 'function' ? getEthTodayClient().dateStr : new Date().toISOString().slice(0, 10)).slice(0, 7);
  if (monthInp && !monthInp.value) monthInp.value = defaultMonth;
  const month = monthInp?.value || defaultMonth;

  const qs = new URLSearchParams({
    username: currentStaffUser.username || '',
    displayName: currentStaffUser.displayName || '',
    employeeId: currentStaffUser.employeeId || '',
    month
  });
  try {
    const res = await fetch(`/api/hr/my-portal?${qs.toString()}`);
    const data = await res.json();
    myPortalCache = data;
    const unlinkedBox = document.getElementById('myPortalUnlinkedBox');
    const contentBox = document.getElementById('myPortalContent');
    const reqBtn = document.getElementById('myPortalReqLeaveBtn');

    if (!data.linked) {
      unlinkedBox?.classList.remove('hidden');
      contentBox?.classList.add('hidden');
      reqBtn?.classList.add('hidden');
      if (document.getElementById('myPortalUnlinkedMsg')) document.getElementById('myPortalUnlinkedMsg').textContent = data.message || 'Not linked to an HR employee profile.';
      return;
    }

    unlinkedBox?.classList.add('hidden');
    contentBox?.classList.remove('hidden');
    reqBtn?.classList.remove('hidden');

    const emp = data.employee || {};
    const sum = data.attendanceSummary || {};
    const bal = data.leaveBalance || {};
    const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    if (document.getElementById('myPortalEmpName')) document.getElementById('myPortalEmpName').textContent = `${emp.fullName} (${emp.employeeCode || 'EMP'})`;
    if (document.getElementById('myPortalEmpMeta')) document.getElementById('myPortalEmpMeta').textContent = `${emp.roleTitle || 'Staff'} · ${emp.department || '—'} · Personal Attendance, Leave & Payslips`;

    // Today's Self-Service Attendance Status & Device ID Badge
    try {
      const dev = await getAttendanceDeviceIdentity();
      const todayRec = data.todayAttendance || null;
      const stBadge = document.getElementById('myTodayStatusBadge');
      const timesEl = document.getElementById('myTodayTimesLabel');
      const devBadge = document.getElementById('myDeviceIdBadge');
      const lockEl = document.getElementById('myDeviceLockStatus');
      if (stBadge) {
        if (!todayRec) {
          stBadge.textContent = 'Not Checked In';
          stBadge.className = 'px-2 py-0.5 rounded border text-[10px] font-bold bg-slate-100 border-slate-200 text-slate-600';
        } else if (todayRec.checkOut) {
          stBadge.textContent = 'Checked Out';
          stBadge.className = 'px-2 py-0.5 rounded border text-[10px] font-bold bg-emerald-50 border-emerald-200 text-emerald-700';
        } else if ((todayRec.status || '').toUpperCase() === 'LATE') {
          stBadge.textContent = `Checked In (Late ${todayRec.lateMinutes || 0}m)`;
          stBadge.className = 'px-2 py-0.5 rounded border text-[10px] font-bold bg-amber-50 border-amber-200 text-amber-800';
        } else {
          stBadge.textContent = 'Checked In';
          stBadge.className = 'px-2 py-0.5 rounded border text-[10px] font-bold bg-sky-50 border-sky-200 text-[#0284c7]';
        }
      }
      if (timesEl) {
        if (!todayRec) {
          timesEl.textContent = `Date: ${data.todayDate || 'Today'} — Scan the Office Attendance Code poster to Check-In (GMT+3).`;
        } else if (todayRec.checkOut) {
          timesEl.textContent = `Date: ${todayRec.date} · Check-In: ${todayRec.checkIn} · Check-Out: ${todayRec.checkOut} · Worked: ${Number(todayRec.workedHours || 0).toFixed(2)} hrs`;
        } else {
          timesEl.textContent = `Date: ${todayRec.date} · Check-In: ${todayRec.checkIn || '—'} · Scan again when leaving to Check-Out.`;
        }
      }
      if (devBadge) devBadge.textContent = `Device: ${dev.deviceId} (${dev.deviceLabel})`;
      if (lockEl) {
        const reg = data.registeredDevice;
        if (!reg || !reg.deviceId) {
          lockEl.textContent = data.requireDeviceLock === false ? 'Device Lock: Off' : 'Will lock to this phone on first scan';
          lockEl.className = 'text-[10px] font-semibold text-sky-700';
        } else if (reg.deviceId === dev.deviceId) {
          lockEl.textContent = '✓ Verified Phone';
          lockEl.className = 'text-[10px] font-bold text-emerald-700';
        } else {
          lockEl.textContent = `Locked to ${reg.deviceId} (Ask HR to reset)`;
          lockEl.className = 'text-[10px] font-bold text-rose-600';
        }
      }
    } catch (devErr) {
      console.warn('Device ID check error:', devErr);
    }

    if (document.getElementById('myKpiPresent')) document.getElementById('myKpiPresent').textContent = sum.present || 0;
    if (document.getElementById('myKpiWorkedHrs')) document.getElementById('myKpiWorkedHrs').textContent = `${Number(sum.totalWorkedHours || 0).toFixed(1)} hrs worked`;
    if (document.getElementById('myKpiLate')) document.getElementById('myKpiLate').textContent = sum.late || 0;
    if (document.getElementById('myKpiLateMin')) document.getElementById('myKpiLateMin').textContent = `${sum.totalLateMinutes || 0} min late`;
    if (document.getElementById('myKpiAbsent')) document.getElementById('myKpiAbsent').textContent = sum.absent || 0;
    if (document.getElementById('myKpiOnLeaveSub')) document.getElementById('myKpiOnLeaveSub').textContent = `${sum.onLeave || 0} on leave · ${sum.halfDay || 0} half-day`;
    if (document.getElementById('myKpiLeaveBal')) document.getElementById('myKpiLeaveBal').textContent = `${bal.remainingDays ?? 0} / ${bal.entitledDays ?? 0}`;
    if (document.getElementById('myKpiLeaveSub')) document.getElementById('myKpiLeaveSub').textContent = `${bal.usedDays ?? 0} used · ${bal.pendingDays ?? 0} pending`;

    // My Leave Requests
    const lvHead = document.getElementById('myLeaveHead');
    const lvBody = document.getElementById('myLeaveBody');
    const lvs = data.leaveRequests || [];
    if (lvHead && lvBody) {
      lvHead.innerHTML = `<tr><th>Leave Type</th><th>Dates</th><th class="text-center">Days</th><th>Reason / HR Decision</th><th class="text-center">Status</th><th class="text-right">Action</th></tr>`;
      lvBody.innerHTML = lvs.length === 0
        ? `<tr><td colspan="6" class="py-6 text-center text-slate-400">You have not submitted any leave requests yet.</td></tr>`
        : lvs.map(l => {
          const st = (l.status || 'PENDING').toUpperCase();
          const cls = st === 'APPROVED' ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
            : st === 'REJECTED' ? 'bg-rose-50 border-rose-200 text-rose-700'
            : 'bg-amber-50 border-amber-300 text-amber-800';
          return `<tr class="hover:bg-slate-50">
            <td class="font-bold text-slate-900">${escapeHtml(l.leaveType)}</td>
            <td class="whitespace-nowrap">${escapeHtml(l.startDate)} → ${escapeHtml(l.endDate || l.startDate)}</td>
            <td class="text-center font-bold">${l.days}d</td>
            <td class="text-slate-600">${escapeHtml(l.reason || '—')}${l.decisionNote ? `<div class="text-[10px] font-semibold text-rose-600 mt-0.5">HR Note: ${escapeHtml(l.decisionNote)}</div>` : ''}</td>
            <td class="text-center"><span class="px-2 py-0.5 rounded border text-[10px] font-bold ${cls}">${st}</span></td>
            <td class="text-right whitespace-nowrap">${st === 'PENDING' ? `<button type="button" onclick="cancelMyLeaveRequest('${l.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Cancel</button>` : `<button type="button" onclick="printMyLeaveSlipFromPortal('${l.id}')" class="text-[#0284c7] hover:underline font-bold cursor-pointer">Print Slip</button>`}</td>
          </tr>`;
        }).join('');
    }

    // My Attendance Logs
    const aHead = document.getElementById('myAttHead');
    const aBody = document.getElementById('myAttBody');
    const logs = data.attendanceLogs || [];
    if (aHead && aBody) {
      aHead.innerHTML = `<tr><th>Date</th><th>Status</th><th>Time</th><th class="text-center">Late (m)</th><th class="text-right">Hrs</th></tr>`;
      aBody.innerHTML = logs.length === 0
        ? `<tr><td colspan="5" class="py-6 text-center text-slate-400">No attendance logs for ${escapeHtml(month)}.</td></tr>`
        : logs.map(a => {
          const st = (a.status || 'PRESENT').toUpperCase();
          const cls = ['PRESENT', 'PRESENT_OFFICE', 'FIELD_PORT'].includes(st) ? 'bg-emerald-50 text-emerald-700'
            : st === 'LATE' ? 'bg-amber-50 text-amber-800'
            : st === 'ABSENT' ? 'bg-rose-50 text-rose-700'
            : 'bg-sky-50 text-[#0284c7]';
          return `<tr class="hover:bg-slate-50">
            <td class="font-semibold whitespace-nowrap">${escapeHtml(a.date)}</td>
            <td><span class="px-2 py-0.5 rounded text-[10px] font-bold ${cls}">${st}</span></td>
            <td class="font-mono text-[11px]">${escapeHtml(a.checkIn || '—')}${a.checkOut ? `–${escapeHtml(a.checkOut)}` : ''}</td>
            <td class="text-center font-bold ${a.lateMinutes > 0 ? 'text-amber-700' : 'text-slate-400'}">${a.lateMinutes || 0}</td>
            <td class="text-right font-mono">${Number(a.workedHours || 0).toFixed(1)}h</td>
          </tr>`;
        }).join('');
    }

    // My Posted Payslips
    const pHead = document.getElementById('myPayslipHead');
    const pBody = document.getElementById('myPayslipBody');
    const slips = data.payslips || [];
    if (pHead && pBody) {
      pHead.innerHTML = `<tr><th>Month</th><th>Payroll #</th><th class="text-right">Gross</th><th class="text-right">Net Pay</th><th class="text-right">Slip</th></tr>`;
      pBody.innerHTML = slips.length === 0
        ? `<tr><td colspan="5" class="py-6 text-center text-slate-400">No posted payslips available yet.</td></tr>`
        : slips.map((s, idx) => `<tr class="hover:bg-slate-50">
          <td class="font-bold text-slate-900">${escapeHtml(s.month)}</td>
          <td class="font-mono text-[#0284c7]">${escapeHtml(s.payrollNumber)}</td>
          <td class="text-right tabular-nums">${fmt(s.grossPay)}</td>
          <td class="text-right font-extrabold text-emerald-700 tabular-nums">${fmt(s.netPay)} ETB</td>
          <td class="text-right"><button type="button" onclick="printMyPayslip(${idx})" class="text-[#0284c7] hover:underline font-bold cursor-pointer">Print A4</button></td>
        </tr>`).join('');
    }
  } catch (err) {
    console.error('My Portal error:', err);
  }
}

function openMyLeaveModal() {
  if (!myPortalCache?.linked) return alert('Your account is not linked to an HR Employee profile.');
  const today = (typeof getEthTodayClient === 'function' ? getEthTodayClient().dateStr : new Date().toISOString().slice(0, 10));
  const bal = myPortalCache.leaveBalance || {};
  const lvTypes = ['Annual Leave', 'Sick Leave', 'Maternity Leave', 'Paternity Leave', 'Marriage / Bereavement', 'Emergency Leave', 'Unpaid Leave'];
  const modal = ensureDehabOverlayModal();
  modal.innerHTML = `
    <div class="bg-white rounded-xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden">
      <div class="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h3 class="text-sm font-extrabold text-slate-900">Request Leave</h3>
          <p class="text-[11px] text-slate-500">Annual Balance Remaining: <strong>${bal.remainingDays ?? 0} / ${bal.entitledDays ?? 0} days</strong></p>
        </div>
        <button type="button" onclick="document.getElementById('dehabProfileBadgeModal').classList.add('hidden')" class="text-slate-400 hover:text-slate-700 font-bold text-lg cursor-pointer">&times;</button>
      </div>
      <div class="p-5 space-y-3 text-xs">
        <div>
          <label class="block font-bold mb-1">Leave Type</label>
          <select id="myLvType" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${lvTypes.map(t => `<option>${t}</option>`).join('')}</select>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block font-bold mb-1">Start Date *</label><input type="date" id="myLvStart" value="${today}" onchange="recalcMyLeaveDays()" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
          <div><label class="block font-bold mb-1">End Date *</label><input type="date" id="myLvEnd" value="${today}" onchange="recalcMyLeaveDays()" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        </div>
        <div><label class="block font-bold mb-1">Total Days</label><input type="number" id="myLvDays" value="1" min="0.5" step="0.5" class="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"></div>
        <div><label class="block font-bold mb-1">Reason *</label><textarea id="myLvReason" rows="2" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="Explain your leave request..."></textarea></div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="document.getElementById('dehabProfileBadgeModal').classList.add('hidden')" class="px-4 py-2 rounded-lg border border-slate-300 font-bold text-slate-700 cursor-pointer">Cancel</button>
          <button type="button" onclick="submitMyLeaveRequest()" class="px-4 py-2 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold cursor-pointer">Submit Request</button>
        </div>
      </div>
    </div>`;
  modal.classList.remove('hidden');
}

function recalcMyLeaveDays() {
  const s = document.getElementById('myLvStart')?.value;
  const e = document.getElementById('myLvEnd')?.value;
  const inp = document.getElementById('myLvDays');
  if (s && e && inp && e >= s) {
    inp.value = Math.max(1, Math.round((new Date(e + 'T00:00:00') - new Date(s + 'T00:00:00')) / 86400000) + 1);
  }
}

async function submitMyLeaveRequest() {
  const leaveType = document.getElementById('myLvType')?.value || 'Annual Leave';
  const startDate = document.getElementById('myLvStart')?.value;
  const endDate = document.getElementById('myLvEnd')?.value;
  const days = Number(document.getElementById('myLvDays')?.value || 1);
  const reason = (document.getElementById('myLvReason')?.value || '').trim();
  if (!startDate || !endDate || endDate < startDate) return alert('Please select a valid date range.');
  try {
    const res = await fetch('/api/hr/my/leave', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: currentStaffUser?.username || '',
        displayName: currentStaffUser?.displayName || '',
        employeeId: currentStaffUser?.employeeId || '',
        leaveType, startDate, endDate, days, reason
      })
    });
    const data = await res.json();
    if (!res.ok) return alert(data.error || 'Failed to submit leave request');
    document.getElementById('dehabProfileBadgeModal').classList.add('hidden');
    showToast('✅ Leave request submitted! Track approval status here.', 'success');
    await loadMyPortalView();
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

async function cancelMyLeaveRequest(id) {
  if (!confirm('Cancel this pending leave request?')) return;
  try {
    const res = await fetch(`/api/hr/my/leave/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) return alert(data.error || 'Could not cancel request');
    showToast('Leave request cancelled.', 'info');
    await loadMyPortalView();
  } catch (err) { alert('Error: ' + err.message); }
}

function printMyLeaveSlipFromPortal(id) {
  const lv = (myPortalCache?.leaveRequests || []).find(x => x.id === id);
  if (!lv) return;
  const emp = myPortalCache?.employee || {};
  const bal = myPortalCache?.leaveBalance || {};
  const win = window.open('', '_blank', 'width=800,height=900');
  if (!win) return alert('Allow pop-ups to print leave slip.');
  win.document.write(`<!DOCTYPE html><html><head><title>Leave Slip — ${escapeHtml(lv.employeeName)}</title>
    <style>body{font-family:Arial,sans-serif;color:#0f172a;padding:36px;max-width:720px;margin:0 auto;font-size:13px;line-height:1.6;}
    .hdr{border-bottom:3px solid #0284c7;padding-bottom:10px;margin-bottom:20px;display:flex;justify-content:space-between;}
    .box{border:1px solid #cbd5e1;border-radius:8px;padding:14px 18px;background:#f8fafc;}
    .sig{display:flex;justify-content:space-between;margin-top:60px;} .sig div{width:30%;border-top:1px solid #334155;padding-top:6px;text-align:center;font-size:11px;}</style></head><body>
    <div class="hdr"><div><h2 style="color:#0284c7;margin:0;">NOHADA TRADING PLC</h2><div style="font-size:12px;color:#475569;">Leave Approval Slip</div></div>
    <div style="text-align:right;"><strong>Status: ${escapeHtml(lv.status)}</strong><br>${escapeHtml(lv.decisionDate || lv.startDate)}</div></div>
    <div class="box"><strong>Employee:</strong> ${escapeHtml(lv.employeeName)} (${escapeHtml(emp.employeeCode || '')})<br><strong>Department:</strong> ${escapeHtml(emp.department || '—')}<br><strong>Type:</strong> ${escapeHtml(lv.leaveType)}<br><strong>Period:</strong> ${escapeHtml(lv.startDate)} to ${escapeHtml(lv.endDate || lv.startDate)} (${lv.days}d)<br><strong>Reason:</strong> ${escapeHtml(lv.reason || '—')}<br><strong>Annual Remaining:</strong> ${bal.remainingDays ?? 0} / ${bal.entitledDays ?? 0} days${lv.decisionNote ? `<br><strong>HR Note:</strong> ${escapeHtml(lv.decisionNote)}` : ''}</div>
    <div class="sig"><div>Employee</div><div>HR Officer</div><div>General Manager</div></div>
    <script>setTimeout(()=>window.print(),300);</script></body></html>`);
  win.document.close();
}

function printMyPayslip(idx) {
  const slip = (myPortalCache?.payslips || [])[idx];
  if (!slip || typeof renderPayslipHtmlWindow !== 'function') return;
  renderPayslipHtmlWindow(slip);
}

// =============================================================================
// UNIQUE DEVICE ID ENGINE & SELF-SCAN OFFICE ATTENDANCE CODE
// =============================================================================
const NOHADA_DEVICE_KEY = 'nohada_att_device_id';
let selfScanZxingReader = null;
let selfScanStreamActive = false;

function detectDeviceLabel() {
  const ua = navigator.userAgent || '';
  let os = 'Device';
  if (/android/i.test(ua)) os = 'Android';
  else if (/iphone|ipad|ipod/i.test(ua)) os = 'iPhone';
  else if (/windows/i.test(ua)) os = 'Windows';
  else if (/mac os/i.test(ua)) os = 'Mac';
  else if (/linux/i.test(ua)) os = 'Linux';
  let browser = 'Browser';
  if (/edg/i.test(ua)) browser = 'Edge';
  else if (/chrome|crios/i.test(ua) && !/opr|opera/i.test(ua)) browser = 'Chrome';
  else if (/safari/i.test(ua) && !/chrome|crios/i.test(ua)) browser = 'Safari';
  else if (/firefox|fxios/i.test(ua)) browser = 'Firefox';
  return `${os} · ${browser}`;
}

function readDeviceIdFromIndexedDB() {
  return new Promise(resolve => {
    try {
      if (!window.indexedDB) return resolve('');
      const req = indexedDB.open('NohadaAttendanceDB', 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains('deviceMeta')) {
          req.result.createObjectStore('deviceMeta', { keyPath: 'key' });
        }
      };
      req.onsuccess = () => {
        try {
          const tx = req.result.transaction('deviceMeta', 'readonly');
          const getReq = tx.objectStore('deviceMeta').get(NOHADA_DEVICE_KEY);
          getReq.onsuccess = () => resolve(getReq.result?.value || '');
          getReq.onerror = () => resolve('');
        } catch (e) { resolve(''); }
      };
      req.onerror = () => resolve('');
    } catch (e) { resolve(''); }
  });
}

function saveDeviceIdToIndexedDB(val) {
  return new Promise(resolve => {
    try {
      if (!window.indexedDB) return resolve(false);
      const req = indexedDB.open('NohadaAttendanceDB', 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains('deviceMeta')) {
          req.result.createObjectStore('deviceMeta', { keyPath: 'key' });
        }
      };
      req.onsuccess = () => {
        try {
          const tx = req.result.transaction('deviceMeta', 'readwrite');
          tx.objectStore('deviceMeta').put({ key: NOHADA_DEVICE_KEY, value: val });
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (e) { resolve(false); }
      };
      req.onerror = () => resolve(false);
    } catch (e) { resolve(false); }
  });
}

async function computeDeviceFingerprintHash() {
  const parts = [
    navigator.userAgent || '',
    navigator.platform || '',
    `${screen.width || 0}x${screen.height || 0}`,
    String(window.devicePixelRatio || 1),
    String(navigator.hardwareConcurrency || 0),
    String(navigator.maxTouchPoints || 0),
    (Intl.DateTimeFormat().resolvedOptions().timeZone || '')
  ].join('|');
  try {
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(parts));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 24);
    }
  } catch (e) {}
  // Fallback hash for non-HTTPS local LAN testing
  let h = 2166136261;
  for (let i = 0; i < parts.length; i++) {
    h ^= parts.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ('00000000' + (h >>> 0).toString(16)).slice(-8);
}

function generateNewDeviceId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint8Array(8);
  if (window.crypto && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < 8; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  let code = '';
  for (let i = 0; i < 8; i++) code += chars[arr[i] % chars.length];
  return `NHD-DEV-${code}`;
}

async function getAttendanceDeviceIdentity() {
  let id = '';
  try { id = localStorage.getItem(NOHADA_DEVICE_KEY) || ''; } catch (e) {}
  if (!id) id = await readDeviceIdFromIndexedDB();
  if (!id) id = generateNewDeviceId();
  try { localStorage.setItem(NOHADA_DEVICE_KEY, id); } catch (e) {}
  await saveDeviceIdToIndexedDB(id);
  const deviceFingerprint = await computeDeviceFingerprintHash();
  const deviceLabel = detectDeviceLabel();
  return { deviceId: id, deviceFingerprint, deviceLabel };
}

async function openSelfAttendanceScanner() {
  if (!myPortalCache?.linked) return alert('Your account is not linked to an HR Employee profile.');
  const modal = document.getElementById('modalSelfScanAttendance');
  const statusEl = document.getElementById('selfScanStatusMsg');
  const devEl = document.getElementById('selfScanModalDeviceId');
  const manualInp = document.getElementById('selfScanManualCodeInput');
  if (!modal) return;
  if (manualInp) manualInp.value = '';
  modal.classList.remove('hidden');
  refreshIcons();

  const dev = await getAttendanceDeviceIdentity();
  if (devEl) devEl.textContent = `${dev.deviceId} (${dev.deviceLabel})`;
  if (statusEl) statusEl.textContent = 'Starting camera... Point at the Office QR or Barcode poster.';

  try {
    if (!window.ZXing || !ZXing.BrowserMultiFormatReader) {
      if (statusEl) statusEl.textContent = 'Camera scanner library unavailable. Enter the Office Code below.';
      return;
    }
    if (selfScanZxingReader) {
      try { selfScanZxingReader.reset(); } catch (e) {}
    }
    selfScanZxingReader = new ZXing.BrowserMultiFormatReader();
    selfScanStreamActive = true;
    const devices = await selfScanZxingReader.listVideoInputDevices();
    let chosenId = undefined;
    if (Array.isArray(devices) && devices.length > 0) {
      const rear = devices.find(d => /back|rear|environment/i.test(d.label || ''));
      chosenId = rear ? rear.deviceId : devices[devices.length - 1].deviceId;
    }
    await selfScanZxingReader.decodeFromVideoDevice(chosenId, 'selfScanVideoPreview', (result) => {
      if (result && selfScanStreamActive) {
        selfScanStreamActive = false;
        const txt = (result.getText ? result.getText() : String(result)).trim();
        if (statusEl) statusEl.textContent = `Scanned: ${txt}. Submitting...`;
        submitSelfAttendanceCode(txt);
      }
    });
    if (statusEl) statusEl.textContent = 'Ready! Point your camera at the Office Attendance Poster.';
  } catch (err) {
    if (statusEl) statusEl.textContent = 'Camera permission denied or unavailable. Enter the Office Code manually below.';
    console.warn('Self-scan camera error:', err);
  }
}

function closeSelfAttendanceScanner() {
  selfScanStreamActive = false;
  if (selfScanZxingReader) {
    try { selfScanZxingReader.reset(); } catch (e) {}
  }
  const video = document.getElementById('selfScanVideoPreview');
  if (video && video.srcObject) {
    try {
      video.srcObject.getTracks().forEach(t => t.stop());
      video.srcObject = null;
    } catch (e) {}
  }
  const modal = document.getElementById('modalSelfScanAttendance');
  if (modal) modal.classList.add('hidden');
}

async function submitSelfAttendanceCode(scannedCode) {
  const code = String(scannedCode || document.getElementById('selfScanManualCodeInput')?.value || '').trim().toUpperCase();
  if (!code) {
    showToast('Please scan or enter the Office Attendance Code.', 'warning');
    selfScanStreamActive = true;
    return;
  }
  const statusEl = document.getElementById('selfScanStatusMsg');
  try {
    const dev = await getAttendanceDeviceIdentity();
    const res = await fetch('/api/hr/my/attendance/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stationCode: code,
        username: currentStaffUser?.username || '',
        displayName: currentStaffUser?.displayName || '',
        employeeId: currentStaffUser?.employeeId || '',
        deviceId: dev.deviceId,
        deviceFingerprint: dev.deviceFingerprint,
        deviceLabel: dev.deviceLabel
      })
    });
    const data = await res.json();
    if (!res.ok) {
      if (statusEl) statusEl.textContent = data.error || 'Attendance scan rejected.';
      showToast(data.error || 'Attendance scan rejected.', 'error', 6000);
      closeSelfAttendanceScanner();
      return;
    }
    showToast(data.alreadyCompleted ? data.message : `✅ ${data.message}`, data.alreadyCompleted ? 'info' : 'success', 5000);
    closeSelfAttendanceScanner();
    await loadMyPortalView();
  } catch (err) {
    showToast('Network error submitting attendance: ' + err.message, 'error');
    closeSelfAttendanceScanner();
  }
}

// =============================================================================
// BILLS & PAYMENT REMINDERS + TOP NAVBAR NOTIFICATION BELL
// =============================================================================
let cachedRemindersData = { today: '', summary: {}, reminders: [], history: [], erpAlerts: [] };
let activeNotifBellTab = 'bills';
let activeRemindersSubTab = 'active';
let remindersPollTimer = null;
let remindersLiveTickTimer = null;

function formatTitleCase(input) {
  const acronyms = new Set(['ETB', 'USD', 'DJF', 'CNY', 'CPO', 'TIN', 'HR', 'OT', 'VAT', 'PDF', 'CSV', 'ID', 'BL', 'DO', 'EEU', 'ERCA', 'POESSA', 'ABM', 'MOJ', 'NAZ', 'KAL', 'DDL', 'FCL', 'LCL', 'PLC', 'ERP', 'SMS']);
  return String(input || '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .map(w => {
      const up = w.toUpperCase();
      if (acronyms.has(up)) return up;
      if (w.includes('/')) return w.split('/').map(p => acronyms.has(p.toUpperCase()) ? p.toUpperCase() : (p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())).join('/');
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    })
    .join(' ');
}

function getDueTargetMsEat(dateStr) {
  const p = String(dateStr || '').slice(0, 10).split('-').map(Number);
  if (p.length !== 3) return Date.now();
  // End of due date in Africa/Addis_Ababa (GMT+3) = 23:59:59 EAT = 20:59:59 UTC
  return Date.UTC(p[0], p[1] - 1, p[2], 20, 59, 59);
}

function startRemindersLiveTimer() {
  if (remindersLiveTickTimer) clearInterval(remindersLiveTickTimer);
  updateRemindersLiveTimers();
  remindersLiveTickTimer = setInterval(() => {
    const view = document.getElementById('view-reminders');
    if (view && !view.classList.contains('hidden')) {
      updateRemindersLiveTimers();
    }
  }, 1000);
}

function updateRemindersLiveTimers() {
  const nowMs = Date.now();
  const pad = (n) => String(Math.max(0, Math.floor(n))).padStart(2, '0');
  const activeBills = (cachedRemindersData.reminders || []).filter(r => r.active !== false);

  // Update Spotlight Live Timer Banner (most urgent / soonest active bill)
  const nextBill = activeBills[0];
  const titleEl = document.getElementById('remTimerBillTitle');
  const metaEl = document.getElementById('remTimerBillMeta');
  const badgeEl = document.getElementById('remTimerStatusBadge');
  const dEl = document.getElementById('remTimerDays');
  const hEl = document.getElementById('remTimerHours');
  const mEl = document.getElementById('remTimerMins');
  const sEl = document.getElementById('remTimerSecs');

  if (nextBill && dEl && hEl && mEl && sEl) {
    const diffMs = getDueTargetMsEat(nextBill.nextDueDate) - nowMs;
    const isOver = diffMs < 0;
    const absSec = Math.floor(Math.abs(diffMs) / 1000);
    const days = Math.floor(absSec / 86400);
    const hrs = Math.floor((absSec % 86400) / 3600);
    const mins = Math.floor((absSec % 3600) / 60);
    const secs = absSec % 60;

    dEl.textContent = (isOver ? '+' : '') + pad(days);
    hEl.textContent = pad(hrs);
    mEl.textContent = pad(mins);
    sEl.textContent = pad(secs);
    dEl.className = `text-xl font-extrabold font-mono tabular-nums leading-none ${isOver ? 'text-rose-600' : (days <= 3 ? 'text-amber-600' : 'text-[#0284c7]')}`;

    if (titleEl) titleEl.textContent = nextBill.title;
    if (metaEl) metaEl.textContent = `Category: ${formatTitleCase(nextBill.category)} · Due: ${nextBill.nextDueDate}${Number(nextBill.estimatedAmountEtb || 0) > 0 ? ` · ${Number(nextBill.estimatedAmountEtb).toLocaleString()} ETB` : ''}`;
    if (badgeEl) {
      badgeEl.textContent = isOver ? 'Overdue' : formatTitleCase(nextBill.urgency || 'Upcoming');
      badgeEl.className = `px-2 py-0.5 rounded border text-[10px] font-bold ${isOver ? 'bg-rose-50 border-rose-200 text-rose-700' : nextBill.urgency === 'URGENT' ? 'bg-orange-50 border-orange-200 text-orange-700' : nextBill.urgency === 'DUE_SOON' ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`;
    }
  } else if (dEl && hEl && mEl && sEl) {
    dEl.textContent = '00'; hEl.textContent = '00'; mEl.textContent = '00'; sEl.textContent = '00';
    if (titleEl) titleEl.textContent = 'No Active Bills Yet';
    if (metaEl) metaEl.textContent = 'Click Load Default Bills or + Add Reminder to start live countdown timers';
  }

  // Update per-row live countdown badges
  document.querySelectorAll('.rem-live-countdown[data-due]').forEach(el => {
    const diffMs = getDueTargetMsEat(el.dataset.due) - nowMs;
    const isOver = diffMs < 0;
    const absSec = Math.floor(Math.abs(diffMs) / 1000);
    const days = Math.floor(absSec / 86400);
    const hrs = Math.floor((absSec % 86400) / 3600);
    const mins = Math.floor((absSec % 3600) / 60);
    const secs = absSec % 60;
    el.textContent = isOver
      ? `Overdue +${pad(days)}d ${pad(hrs)}h ${pad(mins)}m`
      : `${pad(days)}d ${pad(hrs)}h ${pad(mins)}m ${pad(secs)}s`;
  });
}

function startRemindersPolling() {
  if (remindersPollTimer) clearInterval(remindersPollTimer);
  remindersPollTimer = setInterval(() => {
    if (currentStaffUser && (currentStaffUser.role || '').toUpperCase() !== 'EMPLOYEE') {
      loadRemindersData(false);
    }
  }, 60000);
}

async function loadRemindersData(renderPage = true) {
  try {
    const res = await fetch('/api/reminders');
    if (!res.ok) return;
    cachedRemindersData = await res.json();
    updateNotifBellBadges();
    renderNotifBellDropdown();
    if (renderPage) renderRemindersPage();
  } catch (err) {
    console.warn('Reminders load error:', err);
  }
}

function updateNotifBellBadges() {
  const role = (currentStaffUser?.role || '').toUpperCase();
  const billAlerts = (cachedRemindersData.summary?.activeAlertCount || 0);
  const erpAlerts = role === 'EMPLOYEE' ? 0 : (cachedRemindersData.erpAlerts || []).length;
  const totalAlerts = role === 'EMPLOYEE' ? 0 : (billAlerts + erpAlerts);

  const bellBadge = document.getElementById('navNotifBellBadge');
  if (bellBadge) {
    if (totalAlerts > 0) {
      bellBadge.textContent = totalAlerts > 99 ? '99+' : String(totalAlerts);
      bellBadge.classList.remove('hidden');
      bellBadge.classList.add('flex');
    } else {
      bellBadge.classList.add('hidden');
      bellBadge.classList.remove('flex');
    }
  }

  const sideBadge = document.getElementById('sidebarRemindersBadge');
  if (sideBadge) {
    if (billAlerts > 0) {
      sideBadge.textContent = String(billAlerts);
      sideBadge.classList.remove('hidden');
      sideBadge.classList.add('flex');
    } else {
      sideBadge.classList.add('hidden');
      sideBadge.classList.remove('flex');
    }
  }

  const hdrCnt = document.getElementById('notifBellHeaderCount');
  if (hdrCnt) hdrCnt.textContent = `${totalAlerts} alert${totalAlerts === 1 ? '' : 's'}`;
}

function toggleNotifBellDropdown(forceState) {
  const dd = document.getElementById('notifBellDropdown');
  if (!dd) return;
  const shouldOpen = forceState !== undefined ? forceState : dd.classList.contains('hidden');
  dd.classList.toggle('hidden', !shouldOpen);
  if (shouldOpen) {
    loadRemindersData(false);
    renderNotifBellDropdown();
  }
}

document.addEventListener('click', (e) => {
  const wrap = document.getElementById('notifBellWrap');
  const dd = document.getElementById('notifBellDropdown');
  if (wrap && dd && !wrap.contains(e.target)) dd.classList.add('hidden');
});

function switchNotifBellTab(tab) {
  activeNotifBellTab = tab;
  const bBtn = document.getElementById('notifTabBtn-bills');
  const eBtn = document.getElementById('notifTabBtn-erp');
  if (bBtn) bBtn.className = tab === 'bills' ? 'flex-1 py-2 border-b-2 border-[#0284c7] text-[#0284c7] cursor-pointer' : 'flex-1 py-2 text-slate-500 hover:text-slate-800 cursor-pointer';
  if (eBtn) eBtn.className = tab === 'erp' ? 'flex-1 py-2 border-b-2 border-[#0284c7] text-[#0284c7] cursor-pointer' : 'flex-1 py-2 text-slate-500 hover:text-slate-800 cursor-pointer';
  renderNotifBellDropdown();
}

function renderNotifBellDropdown() {
  const listEl = document.getElementById('notifBellList');
  if (!listEl) return;

  if (activeNotifBellTab === 'erp') {
    const alerts = cachedRemindersData.erpAlerts || [];
    if (!alerts.length) {
      listEl.innerHTML = `<div class="py-6 px-4 text-center text-slate-400">No urgent ERP alerts right now.</div>`;
      return;
    }
    listEl.innerHTML = alerts.map(a => {
      const cls = a.urgency === 'OVERDUE' ? 'bg-rose-50 text-rose-700 border-rose-200'
        : a.urgency === 'URGENT' ? 'bg-orange-50 text-orange-700 border-orange-200'
        : 'bg-amber-50 text-amber-800 border-amber-200';
      const cd = a.daysLeft < 0 ? `${Math.abs(a.daysLeft)}d overdue` : a.daysLeft === 0 ? 'TODAY' : `${a.daysLeft}d left`;
      return `<div onclick="toggleNotifBellDropdown(false); switchView('${a.view}');" class="px-4 py-3 hover:bg-slate-50 cursor-pointer flex items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="font-bold text-slate-900 truncate">${escapeHtml(a.title)}</div>
          <div class="text-[10.5px] text-slate-500 truncate">${escapeHtml(a.detail)}</div>
        </div>
        <span class="px-2 py-0.5 rounded border text-[9.5px] font-bold whitespace-nowrap ${cls}">${cd}</span>
      </div>`;
    }).join('');
    return;
  }

  const billAlerts = (cachedRemindersData.reminders || []).filter(r => r.active !== false && r.isAlertActive);
  if (!billAlerts.length) {
    listEl.innerHTML = `<div class="py-6 px-4 text-center text-slate-400">No bills due soon. Click "Manage All" to add Electricity, Rent, Wi-Fi or Salary reminders.</div>`;
    return;
  }
  listEl.innerHTML = billAlerts.map(r => {
    const cls = (r.urgency === 'OVERDUE' || r.urgency === 'DUE_TODAY') ? 'bg-rose-50 text-rose-700 border-rose-200'
      : r.urgency === 'URGENT' ? 'bg-orange-50 text-orange-700 border-orange-200'
      : 'bg-amber-50 text-amber-800 border-amber-200';
    const cd = r.daysRemaining < 0 ? `${Math.abs(r.daysRemaining)}d OVERDUE` : r.daysRemaining === 0 ? 'DUE TODAY' : `${r.daysRemaining}d left`;
    return `<div class="px-4 py-3 hover:bg-slate-50 flex items-center justify-between gap-2">
      <div class="min-w-0">
        <div class="font-bold text-slate-900 truncate">${escapeHtml(r.title)}</div>
        <div class="text-[10.5px] text-slate-500">Due: ${escapeHtml(r.nextDueDate)}${Number(r.estimatedAmountEtb || 0) > 0 ? ` · ${Number(r.estimatedAmountEtb).toLocaleString()} ETB` : ''}</div>
      </div>
      <div class="flex flex-col items-end gap-1 flex-shrink-0">
        <span class="px-2 py-0.5 rounded border text-[9.5px] font-bold ${cls}">${cd}</span>
        <button type="button" onclick="toggleNotifBellDropdown(false); openMarkReminderPaidModal('${r.id}');" class="text-[10px] font-bold text-[#0284c7] hover:underline cursor-pointer">Mark Paid</button>
      </div>
    </div>`;
  }).join('');
}

function switchRemindersSubTab(tab) {
  activeRemindersSubTab = tab;
  document.getElementById('remPane-active')?.classList.toggle('hidden', tab !== 'active');
  document.getElementById('remPane-history')?.classList.toggle('hidden', tab !== 'history');
  const aBtn = document.getElementById('remSubTabBtn-active');
  const hBtn = document.getElementById('remSubTabBtn-history');
  if (aBtn) aBtn.className = tab === 'active' ? 'px-3.5 py-1.5 rounded-md bg-white text-[#0284c7] font-bold shadow-2xs cursor-pointer' : 'px-3.5 py-1.5 rounded-md text-slate-600 hover:text-slate-900 font-semibold cursor-pointer';
  if (hBtn) hBtn.className = tab === 'history' ? 'px-3.5 py-1.5 rounded-md bg-white text-[#0284c7] font-bold shadow-2xs cursor-pointer' : 'px-3.5 py-1.5 rounded-md text-slate-600 hover:text-slate-900 font-semibold cursor-pointer';
}

function renderRemindersPage() {
  const s = cachedRemindersData.summary || {};
  const fmt = (v) => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (document.getElementById('remKpiOverdue')) document.getElementById('remKpiOverdue').textContent = s.overdueCount || 0;
  if (document.getElementById('remKpiDueSoon')) document.getElementById('remKpiDueSoon').textContent = s.dueSoonCount || 0;
  if (document.getElementById('remKpiUpcoming')) document.getElementById('remKpiUpcoming').textContent = s.upcomingCount || 0;
  if (document.getElementById('remKpiMonthlyEtb')) document.getElementById('remKpiMonthlyEtb').textContent = `${fmt(s.totalMonthlyEtb || 0)} ETB`;

  const head = document.getElementById('remTableHead');
  const body = document.getElementById('remTableBody');
  if (head && body) {
    const q = (document.getElementById('remSearch')?.value || '').toLowerCase().trim();
    const catF = (document.getElementById('remCatFilter')?.value || '').toUpperCase();
    const stF = (document.getElementById('remStatusFilter')?.value || '').toUpperCase();
    const list = (cachedRemindersData.reminders || []).filter(r => {
      if (catF && (r.category || '').toUpperCase() !== catF) return false;
      if (stF && (r.urgency || '').toUpperCase() !== stF) return false;
      if (!q) return true;
      return (r.title || '').toLowerCase().includes(q) || (r.vendorName || '').toLowerCase().includes(q) || (r.notes || '').toLowerCase().includes(q);
    });

    head.innerHTML = `<tr>
      <th>Bill / Category</th><th>Cycle &amp; Alert Days</th><th>Next Due Date</th><th>Countdown / Progress</th><th class="text-right">Est. Amount (ETB)</th><th class="text-center">Status</th><th class="text-right">Actions</th>
    </tr>`;
    body.innerHTML = list.length === 0
      ? `<tr><td colspan="7" class="py-8 text-center text-slate-400">No reminders found. Click <strong>Load Default Bills</strong> (Electricity, Rent, Wi-Fi, Salary) or <strong>+ Add Reminder</strong>.</td></tr>`
      : list.map(r => {
        const badgeCls = (r.urgency === 'OVERDUE' || r.urgency === 'DUE_TODAY') ? 'bg-rose-50 border-rose-200 text-rose-700'
          : r.urgency === 'URGENT' ? 'bg-orange-50 border-orange-200 text-orange-700'
          : r.urgency === 'DUE_SOON' ? 'bg-amber-50 border-amber-300 text-amber-800'
          : 'bg-emerald-50 border-emerald-200 text-emerald-700';
        const barCls = (r.urgency === 'OVERDUE' || r.urgency === 'DUE_TODAY') ? 'bg-rose-500'
          : r.urgency === 'URGENT' ? 'bg-orange-500'
          : r.urgency === 'DUE_SOON' ? 'bg-amber-500'
          : 'bg-emerald-500';
        const cdText = r.daysRemaining < 0 ? `${Math.abs(r.daysRemaining)}d OVERDUE` : r.daysRemaining === 0 ? 'DUE TODAY' : `${r.daysRemaining} day(s) left`;
        return `<tr class="hover:bg-slate-50 ${r.active === false ? 'opacity-60' : ''}">
          <td><div class="font-bold text-slate-900">${escapeHtml(r.title)}</div><div class="text-[10px] text-slate-500">${escapeHtml(formatTitleCase(r.category))}${r.vendorName ? ` · ${escapeHtml(r.vendorName)}` : ''}</div></td>
          <td class="text-xs"><div><strong>Every ${r.cycleDays}d</strong> ${r.recurring !== false ? '<span class="text-[#0284c7] font-bold">(Auto)</span>' : '<span class="text-slate-400">(One-Time)</span>'}</div><div class="text-[10px] text-slate-500">Alerts: ${(r.alertDays || []).join(', ')}d Before</div></td>
          <td class="font-mono font-semibold whitespace-nowrap">${escapeHtml(r.nextDueDate)}${r.lastPaidDate ? `<div class="text-[10px] text-slate-400 font-sans">Last: ${escapeHtml(r.lastPaidDate)}</div>` : ''}</td>
          <td class="min-w-[175px]"><div class="flex justify-between text-[10px] font-bold mb-1"><span class="font-mono ${r.active === false ? 'text-slate-400' : 'rem-live-countdown text-slate-800'}" ${r.active === false ? '' : `data-due="${escapeHtml(r.nextDueDate)}"`}>${r.active === false ? 'Completed' : cdText}</span><span>${r.progressPct}%</span></div><div class="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden"><div class="h-full ${barCls}" style="width:${r.progressPct}%"></div></div></td>
          <td class="text-right font-bold tabular-nums">${fmt(r.estimatedAmountEtb || 0)}</td>
          <td class="text-center"><span class="px-2 py-0.5 rounded border text-[10px] font-bold ${badgeCls}">${r.active === false ? 'Paid / Done' : formatTitleCase(r.urgency)}</span></td>
          <td class="text-right whitespace-nowrap space-x-1.5">
            ${r.active !== false ? `<button type="button" onclick="openMarkReminderPaidModal('${r.id}')" class="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer">Mark Paid</button>` : ''}
            <button type="button" onclick="openReminderModal('${r.id}')" class="text-[#0284c7] hover:underline font-bold cursor-pointer">Edit</button>
            <button type="button" onclick="deleteReminderItem('${r.id}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button>
          </td>
        </tr>`;
      }).join('');
  }
  startRemindersLiveTimer();

  const hHead = document.getElementById('remHistHead');
  const hBody = document.getElementById('remHistBody');
  if (hHead && hBody) {
    const hist = cachedRemindersData.history || [];
    hHead.innerHTML = `<tr><th>Paid Date</th><th>Bill</th><th>Category</th><th>Due Date Was</th><th>Account</th><th class="text-right">Paid (ETB)</th><th class="text-center">Finance Sync</th></tr>`;
    hBody.innerHTML = hist.length === 0
      ? `<tr><td colspan="7" class="py-8 text-center text-slate-400">No bill payment history yet.</td></tr>`
      : hist.map(h => `<tr class="hover:bg-slate-50">
        <td class="whitespace-nowrap font-semibold">${escapeHtml(h.paidDate)}</td>
        <td class="font-bold text-slate-900">${escapeHtml(h.title)}</td>
        <td>${escapeHtml(h.category)}</td>
        <td class="font-mono text-slate-500">${escapeHtml(h.dueDateWas || '—')}</td>
        <td class="text-slate-600">${escapeHtml(h.accountSource || '—')}</td>
        <td class="text-right font-extrabold text-emerald-700 tabular-nums">${fmt(h.paidAmountEtb)}</td>
        <td class="text-center">${h.syncedToFinance ? '<span class="badge-pill badge-paid">WOCHI</span>' : '<span class="text-slate-400 text-[10px]">Local</span>'}</td>
      </tr>`).join('');
  }
}

async function seedDefaultRemindersUI() {
  try {
    const res = await fetch('/api/reminders/seed-defaults', { method: 'POST' });
    const data = await res.json();
    if (res.ok) {
      showToast(`✅ Default bills loaded (${data.added || 0} added: Electricity, Rent, Wi-Fi, Salary).`, 'success');
      await loadRemindersData(true);
    }
  } catch (err) { alert('Error: ' + err.message); }
}

function openReminderModal(editId = null) {
  const existing = editId ? (cachedRemindersData.reminders || []).find(r => r.id === editId) : null;
  const today = (typeof getEthTodayClient === 'function' ? getEthTodayClient().dateStr : new Date().toISOString().slice(0, 10));
  const cats = [
    ['ELECTRICITY', 'Electricity (መብራት ክፍያ)'], ['RENT', 'Office / House Rent (የቤት ኪራይ)'],
    ['WIFI', 'Wi-Fi / Internet (ዋይፋይ ክፍያ)'], ['SALARY', 'Staff Salary (ደመወዝ ክፍያ)'],
    ['WATER', 'Water (ውሃ ክፍያ)'], ['TAX', 'Tax / VAT / Gov Fee'], ['OTHER', 'Other / Custom Bill']
  ];
  const alertStr = existing && Array.isArray(existing.alertDays) ? existing.alertDays.join(', ') : '10, 5, 3, 1, 0';
  const modal = ensureDehabOverlayModal();
  modal.innerHTML = `
    <div class="bg-white rounded-xl shadow-2xl w-full max-w-lg border border-slate-200 overflow-hidden">
      <div class="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <h3 class="text-sm font-extrabold text-slate-900">${existing ? 'Edit Bill Reminder' : 'Add Bill / Payment Reminder'}</h3>
        <button type="button" onclick="document.getElementById('dehabProfileBadgeModal').classList.add('hidden')" class="text-slate-400 hover:text-slate-700 font-bold text-lg cursor-pointer">&times;</button>
      </div>
      <div class="p-5 space-y-3 text-xs">
        <div><label class="block font-bold mb-1">Title *</label><input id="remFormTitle" value="${escapeHtml(existing?.title || '')}" placeholder="e.g. Office Electricity Bill" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block font-bold mb-1">Category</label><select id="remFormCat" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${cats.map(([v, l]) => `<option value="${v}" ${(existing?.category || 'OTHER') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          <div><label class="block font-bold mb-1">Estimated Amount (ETB)</label><input type="number" id="remFormAmt" value="${existing?.estimatedAmountEtb ?? 0}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block font-bold mb-1">Next Due Date *</label><input type="date" id="remFormDue" value="${existing?.nextDueDate || today}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
          <div><label class="block font-bold mb-1">Cycle Days (Default 30)</label><input type="number" id="remFormCycle" value="${existing?.cycleDays ?? 30}" min="1" class="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"></div>
        </div>
        <div>
          <label class="block font-bold mb-1">Notify Days Before Due (comma-separated)</label>
          <input id="remFormAlerts" value="${escapeHtml(alertStr)}" placeholder="e.g. 10, 5, 3, 1, 0" class="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono">
          <p class="text-[10px] text-slate-400 mt-0.5">Shows alert in Notification Bell starting from the highest number until paid.</p>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block font-bold mb-1">Default Account</label><select id="remFormAcc" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${['Company Bank / Telebirr', 'Abmehut Telebirr', 'Office Cash Box'].map(a => `<option ${existing?.accountSource === a ? 'selected' : ''}>${a}</option>`).join('')}</select></div>
          <div><label class="block font-bold mb-1">Vendor / Payee</label><input id="remFormVendor" value="${escapeHtml(existing?.vendorName || '')}" placeholder="e.g. EEU / Landlord" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        </div>
        <label class="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer"><input type="checkbox" id="remFormRecurring" ${existing ? (existing.recurring !== false ? 'checked' : '') : 'checked'} class="w-4 h-4 accent-[#0284c7]"> Recurring (auto-roll Next Due Date by Cycle Days after Mark Paid)</label>
        <div><label class="block font-bold mb-1">Notes</label><input id="remFormNotes" value="${escapeHtml(existing?.notes || '')}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="document.getElementById('dehabProfileBadgeModal').classList.add('hidden')" class="px-4 py-2 rounded-lg border border-slate-300 font-bold text-slate-700 cursor-pointer">Cancel</button>
          <button type="button" onclick="submitReminderForm('${editId || ''}')" class="px-4 py-2 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold cursor-pointer">Save Reminder</button>
        </div>
      </div>
    </div>`;
  modal.classList.remove('hidden');
}

async function submitReminderForm(editId) {
  const payload = {
    title: (document.getElementById('remFormTitle')?.value || '').trim(),
    category: document.getElementById('remFormCat')?.value || 'OTHER',
    estimatedAmountEtb: Number(document.getElementById('remFormAmt')?.value || 0),
    nextDueDate: document.getElementById('remFormDue')?.value || '',
    cycleDays: Number(document.getElementById('remFormCycle')?.value || 30),
    alertDays: document.getElementById('remFormAlerts')?.value || '10, 5, 3, 1, 0',
    accountSource: document.getElementById('remFormAcc')?.value || 'Company Bank / Telebirr',
    vendorName: (document.getElementById('remFormVendor')?.value || '').trim(),
    recurring: Boolean(document.getElementById('remFormRecurring')?.checked),
    notes: (document.getElementById('remFormNotes')?.value || '').trim()
  };
  if (!payload.title || !payload.nextDueDate) return alert('Title and Next Due Date are required.');
  try {
    const res = await fetch(editId ? `/api/reminders/${editId}` : '/api/reminders', {
      method: editId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) return alert(data.error || 'Failed to save reminder');
    document.getElementById('dehabProfileBadgeModal').classList.add('hidden');
    showToast('✅ Reminder saved!', 'success');
    await loadRemindersData(true);
  } catch (err) { alert('Error: ' + err.message); }
}

function openMarkReminderPaidModal(id) {
  const r = (cachedRemindersData.reminders || []).find(x => x.id === id);
  if (!r) return;
  const today = (typeof getEthTodayClient === 'function' ? getEthTodayClient().dateStr : new Date().toISOString().slice(0, 10));
  const modal = ensureDehabOverlayModal();
  modal.innerHTML = `
    <div class="bg-white rounded-xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden">
      <div class="px-5 py-4 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between">
        <div>
          <h3 class="text-sm font-extrabold text-emerald-900">Mark Bill as Paid</h3>
          <p class="text-[11px] text-emerald-700">${escapeHtml(r.title)}</p>
        </div>
        <button type="button" onclick="document.getElementById('dehabProfileBadgeModal').classList.add('hidden')" class="text-slate-400 hover:text-slate-700 font-bold text-lg cursor-pointer">&times;</button>
      </div>
      <div class="p-5 space-y-3 text-xs">
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block font-bold mb-1">Paid Amount (ETB) *</label><input type="number" id="remPaidAmt" value="${r.estimatedAmountEtb || 0}" class="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"></div>
          <div><label class="block font-bold mb-1">Paid Date</label><input type="date" id="remPaidDate" value="${today}" class="w-full border border-slate-300 rounded-lg px-3 py-2"></div>
        </div>
        <div><label class="block font-bold mb-1">Account Source</label><select id="remPaidAcc" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white">${['Company Bank / Telebirr', 'Abmehut Telebirr', 'Office Cash Box'].map(a => `<option ${r.accountSource === a ? 'selected' : ''}>${a}</option>`).join('')}</select></div>
        <label class="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 font-semibold text-emerald-900 cursor-pointer">
          <input type="checkbox" id="remPaidSync" checked class="w-4 h-4 accent-emerald-600">
          <span>Auto-post as <strong>WOCHI</strong> in Office Petty Cash Ledger</span>
        </label>
        <div><label class="block font-bold mb-1">Notes / Receipt #</label><input id="remPaidNotes" class="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="Optional reference"></div>
        <div class="text-[11px] text-slate-500">${r.recurring !== false ? `Next due date will auto-roll forward by <strong>+${r.cycleDays} days</strong>.` : 'This is a one-time bill and will be marked completed.'}</div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="document.getElementById('dehabProfileBadgeModal').classList.add('hidden')" class="px-4 py-2 rounded-lg border border-slate-300 font-bold text-slate-700 cursor-pointer">Cancel</button>
          <button type="button" onclick="submitMarkReminderPaid('${r.id}')" class="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer">Confirm Payment</button>
        </div>
      </div>
    </div>`;
  modal.classList.remove('hidden');
}

async function submitMarkReminderPaid(id) {
  const payload = {
    paidAmountEtb: Number(document.getElementById('remPaidAmt')?.value || 0),
    paidDate: document.getElementById('remPaidDate')?.value || '',
    accountSource: document.getElementById('remPaidAcc')?.value || 'Company Bank / Telebirr',
    syncToFinance: Boolean(document.getElementById('remPaidSync')?.checked),
    notes: (document.getElementById('remPaidNotes')?.value || '').trim()
  };
  try {
    const res = await fetch(`/api/reminders/${id}/mark-paid`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) return alert(data.error || 'Failed to mark paid');
    document.getElementById('dehabProfileBadgeModal').classList.add('hidden');
    showToast(`✅ Bill marked paid! Next due: ${data.reminder?.nextDueDate || 'Completed'}`, 'success');
    await loadRemindersData(true);
  } catch (err) { alert('Error: ' + err.message); }
}

async function deleteReminderItem(id) {
  if (!confirm('Delete this reminder?')) return;
  try {
    const res = await fetch(`/api/reminders/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Reminder deleted.', 'info');
      await loadRemindersData(true);
    }
  } catch (err) { console.error(err); }
}

// =============================================================================
// DEHAB EV CARE 28-ATTRIBUTE EMPLOYEE & TAX/PENSION ENGINE
// =============================================================================

function switchEmpTab(tabKey) {
  const tabs = ['identity', 'job', 'contract', 'comp', 'bank'];
  tabs.forEach(t => {
    const content = document.getElementById(`empTabContent_${t}`);
    const btn = document.getElementById(`empTabBtn_${t}`);
    if (content) content.classList.toggle('hidden', t !== tabKey);
    if (btn) {
      if (t === tabKey) {
        btn.className = 'py-2 px-3 border-b-2 border-[#0284c7] text-[#0284c7] flex items-center gap-1.5 cursor-pointer font-bold';
      } else {
        btn.className = 'py-2 px-3 border-b-2 border-transparent text-slate-500 hover:text-slate-800 flex items-center gap-1.5 cursor-pointer font-bold';
      }
    }
  });
}

function openAddEmployeeModal() {
  document.getElementById('empFormId').value = '';
  document.getElementById('empModalTitle').textContent = 'New Employee Personnel Registration File';

  document.getElementById('empFormCode').value = '';
  document.getElementById('empFormFullName').value = '';
  document.getElementById('empFormGender').value = 'MALE';
  document.getElementById('empFormDob').value = '';
  document.getElementById('empFormNationalId').value = '';
  document.getElementById('empFormPhone').value = '';
  document.getElementById('empFormAddress').value = '';
  document.getElementById('empFormEmergContact').value = '';
  document.getElementById('empFormEmergPhone').value = '';

  document.getElementById('empFormJobTitle').value = '';
  document.getElementById('empFormGroup').value = 'OFFICE';
  document.getElementById('empFormEmpType').value = 'PERMANENT';
  document.getElementById('empFormStatus').value = 'ACTIVE';
  document.getElementById('empFormGrade').value = '';

  document.getElementById('empFormHireDate').value = new Date().toISOString().slice(0, 10);
  document.getElementById('empFormProbationDate').value = '';
  document.getElementById('empFormContractEnd').value = '';
  document.getElementById('empFormLeaveEntitlement').value = '25';

  document.getElementById('empFormBaseSalary').value = '';
  document.getElementById('empFormTransportTaxable').value = '0';
  document.getElementById('empFormTransportNonTaxable').value = '600';
  document.getElementById('empFormTelephoneAllow').value = '0';
  document.getElementById('empFormHousingAllow').value = '0';
  document.getElementById('empFormOtherAllow').value = '0';
  document.getElementById('empFormCommRate').value = '0';

  document.getElementById('empFormTin').value = '';
  document.getElementById('empFormPension').value = '';
  document.getElementById('empFormBankName').value = 'Commercial Bank of Ethiopia (CBE)';
  document.getElementById('empFormBankAccount').value = '';
  document.getElementById('empFormTaxExempt').checked = false;
  document.getElementById('empFormPensionExempt').checked = false;
  document.getElementById('empFormNotes').value = '';

  const deptSelect = document.getElementById('empFormDepartment');
  if (deptSelect) {
    const depts = cachedHrData.departments || [
      { id: 'dept-1', name: 'Operations & Customs Clearing' },
      { id: 'dept-2', name: 'Finance & Treasury' },
      { id: 'dept-3', name: 'Inland Transport & Logistics' },
      { id: 'dept-4', name: 'Reception & Customer Service' }
    ];
    deptSelect.innerHTML = depts.map(d => `<option value="${d.id || d.name}">${d.name}</option>`).join('');
  }

  switchEmpTab('identity');
  openModal('modalHrEmployee');
}

async function saveEmployeeRecord() {
  const id = document.getElementById('empFormId').value;
  const fullName = document.getElementById('empFormFullName').value.trim();
  const phone = document.getElementById('empFormPhone').value.trim();
  const jobTitle = document.getElementById('empFormJobTitle').value.trim();
  const baseSalary = Number(document.getElementById('empFormBaseSalary').value || 0);

  if (!fullName || !phone || !jobTitle) {
    alert('Please complete Full Name, Phone Number, and Job Title.');
    return;
  }

  const payload = {
    employeeCode: document.getElementById('empFormCode').value.trim(),
    fullName,
    gender: document.getElementById('empFormGender').value,
    dateOfBirth: document.getElementById('empFormDob').value,
    nationalId: document.getElementById('empFormNationalId').value.trim(),
    phone,
    address: document.getElementById('empFormAddress').value.trim(),
    emergencyContact: document.getElementById('empFormEmergContact').value.trim(),
    emergencyPhone: document.getElementById('empFormEmergPhone').value.trim(),

    jobTitle,
    departmentId: document.getElementById('empFormDepartment').value,
    employeeGroup: document.getElementById('empFormGroup').value,
    employmentType: document.getElementById('empFormEmpType').value,
    status: document.getElementById('empFormStatus').value,
    gradeId: document.getElementById('empFormGrade').value.trim(),

    hireDate: document.getElementById('empFormHireDate').value,
    probationEndDate: document.getElementById('empFormProbationDate').value,
    contractEndDate: document.getElementById('empFormContractEnd').value,
    annualLeaveEntitlement: Number(document.getElementById('empFormLeaveEntitlement').value || 25),

    baseSalary,
    transportAllowance: Number(document.getElementById('empFormTransportTaxable').value || 0),
    nonTaxableTransportAllowance: Number(document.getElementById('empFormTransportNonTaxable').value || 600),
    telephoneAllowance: Number(document.getElementById('empFormTelephoneAllow').value || 0),
    housingAllowance: Number(document.getElementById('empFormHousingAllow').value || 0),
    otherAllowance: Number(document.getElementById('empFormOtherAllow').value || 0),
    commissionRate: Number(document.getElementById('empFormCommRate').value || 0),

    tinNumber: document.getElementById('empFormTin').value.trim(),
    pensionNumber: document.getElementById('empFormPension').value.trim(),
    bankName: document.getElementById('empFormBankName').value,
    bankAccount: document.getElementById('empFormBankAccount').value.trim(),
    taxExempt: document.getElementById('empFormTaxExempt').checked,
    pensionExempt: document.getElementById('empFormPensionExempt').checked,
    notes: document.getElementById('empFormNotes').value.trim()
  };

  try {
    const url = id ? `/api/hr/employees/${id}` : '/api/hr/employees';
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success || res.ok) {
      closeModal('modalHrEmployee');
      await loadHrData();
      alert(`Employee record saved successfully (${payload.fullName})`);
    } else {
      alert(data.error || 'Failed to save employee record');
    }
  } catch (err) {
    alert('Error saving employee: ' + err.message);
  }
}

function generateCode128Svg(text) {
  const clean = (text || 'EMP-1001').toUpperCase();
  let bars = '';
  let x = 10;
  for (let i = 0; i < clean.length; i++) {
    const charCode = clean.charCodeAt(i);
    const width = (charCode % 3) + 1;
    bars += `<rect x="${x}" y="10" width="${width}" height="42" fill="#000000" />`;
    x += width + 2;
    bars += `<rect x="${x}" y="10" width="1" height="42" fill="#ffffff" />`;
    x += 2;
  }
  return `<svg width="${x + 10}" height="60" viewBox="0 0 ${x + 10} 60" xmlns="http://www.w3.org/2000/svg">
    <rect width="100%" height="100%" fill="#ffffff"/>
    ${bars}
    <text x="${(x + 10) / 2}" y="56" text-anchor="middle" font-family="monospace" font-size="10" font-weight="bold" fill="#000000">${clean}</text>
  </svg>`;
}

function openPrintableIdBadge(empId) {
  const list = cachedHrData.employees || [];
  const emp = list.find(e => e.id === empId || e.employeeCode === empId) || list[0];
  if (!emp) return;

  const container = document.getElementById('printableIdBadgeContainer');
  if (!container) return;

  const barcodeSvg = generateCode128Svg(emp.employeeCode || 'NOH-1001');

  container.innerHTML = `
    <div class="border-2 border-slate-900 rounded-2xl p-5 bg-gradient-to-br from-slate-900 to-slate-800 text-white max-w-sm mx-auto shadow-xl space-y-4">
      <div class="flex items-center justify-between border-b border-slate-700 pb-3">
        <div class="flex items-center gap-2">
          <div class="w-8 h-8 rounded-lg bg-white p-1 flex items-center justify-center">
            <img src="/assets/logo.png" alt="Nohada" class="w-full h-full object-contain">
          </div>
          <div>
            <h4 class="font-extrabold text-xs tracking-tight text-white">NOHADA LOGISTICS PLC</h4>
            <p class="text-[9px] text-sky-400 font-bold uppercase tracking-wider">Official Staff ID Badge</p>
          </div>
        </div>
        <span class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[9px] uppercase border border-emerald-500/30">${emp.status || 'ACTIVE'}</span>
      </div>

      <div class="flex gap-3 items-center">
        <div class="w-20 h-24 rounded-xl bg-slate-700 border-2 border-slate-600 flex flex-col items-center justify-center text-slate-400 font-bold shrink-0">
          <i data-lucide="user" class="w-10 h-10 opacity-60"></i>
          <span class="text-[9px] mt-1">PHOTO</span>
        </div>
        <div class="space-y-1 text-xs">
          <div class="font-black text-sm text-white">${escapeHtml(emp.fullName)}</div>
          <div class="font-bold text-sky-400 text-[11px]">${escapeHtml(emp.jobTitle || 'Staff Member')}</div>
          <div class="text-[10px] text-slate-300">Code: <span class="font-mono font-bold text-white">${escapeHtml(emp.employeeCode)}</span></div>
          <div class="text-[10px] text-slate-300">Phone: ${escapeHtml(emp.phone || '-')}</div>
          <div class="text-[10px] text-slate-300">Hire Date: ${escapeHtml(emp.hireDate || '-')}</div>
        </div>
      </div>

      <div class="bg-white rounded-xl p-2.5 flex flex-col items-center justify-center border border-slate-700 shadow-inner">
        ${barcodeSvg}
        <span class="text-[9px] text-slate-500 font-bold tracking-wider mt-1">OFFICIAL BARCODE BADGE • 2018 E.C.</span>
      </div>
    </div>
  `;

  refreshIcons();
  openModal('modalPrintIdBadge');
}

// -----------------------------------------------------------------------------
// MODULE 5: STAFF AUTH, EXECUTIVE REPORTS, CSV EXPORT & REAL EXCEL IMPORTER
// -----------------------------------------------------------------------------
let currentStaffUser = null;
let parsedImportRows = [];

function initStaffSession() {
  try {
    const saved = localStorage.getItem('nohada_staff_user') || sessionStorage.getItem('nohada_staff_user');
    if (saved) currentStaffUser = JSON.parse(saved);
  } catch (e) {}

  const gate = document.getElementById('loginGateScreen');
  if (!currentStaffUser) {
    if (gate) {
      gate.classList.remove('hidden');
      refreshIcons();
    }
    return;
  }

  if (gate) gate.classList.add('hidden');
  applyStaffSessionUI();
  if ((currentStaffUser.role || '').toUpperCase() === 'EMPLOYEE') {
    switchView('my-portal');
  } else {
    switchView('dashboard');
    loadDashboardData();
  }
}

let systemRolesList = [];
let systemRolesData = [];
let systemUsersData = [];

function applyStaffSessionUI() {
  if (!currentStaffUser) return;
  const av = document.getElementById('userAvatarInitial');
  const nameEl = document.getElementById('userDisplayName');
  const roleEl = document.getElementById('userRoleLabel');
  const ddUserEl = document.getElementById('userDropdownUsername');
  if (av) av.textContent = (currentStaffUser.displayName || 'A').charAt(0).toUpperCase();
  if (nameEl) nameEl.textContent = currentStaffUser.displayName || 'Staff User';
  if (roleEl) roleEl.textContent = `${currentStaffUser.role || 'ADMIN'}`;
  if (ddUserEl) ddUserEl.textContent = `${currentStaffUser.username || 'admin'}@nohada.com`;

  const roleCode = (currentStaffUser.role || 'ADMIN').toUpperCase();

  // 5 Strict Department Roles + ADMIN + CHAT ACCESS FOR ALL
  const roleAllowedNavs = {
    ADMIN: null, // Full access
    EMPLOYEE: ['nav-my-portal', 'nav-chat'],
    RECEPTION: ['nav-dashboard', 'nav-my-portal', 'nav-chat', 'nav-rec-overview', 'nav-rec-new', 'nav-rec-files'],
    OPERATIONS: ['nav-dashboard', 'nav-my-portal', 'nav-chat', 'nav-jobs', 'nav-newjob', 'nav-shipment', 'nav-cockpit', 'nav-dj', 'nav-tax'],
    HR: ['nav-dashboard', 'nav-my-portal', 'nav-chat', 'nav-hr-overview', 'nav-hr-employees', 'nav-hr-contracts', 'nav-hr-grades', 'nav-hr-allowances', 'nav-hr-departments', 'nav-hr-roles', 'nav-hr-attendance', 'nav-hr-overtime', 'nav-hr-absences', 'nav-hr-leave', 'nav-hr-payroll-batch', 'nav-reminders'],
    FINANCE: ['nav-dashboard', 'nav-my-portal', 'nav-chat', 'nav-finance-overview', 'nav-finance-desk', 'nav-hr-payroll-batch', 'nav-pettycash', 'nav-cpo', 'nav-clients', 'nav-invoices', 'nav-reminders'],
    TRANSPORT: ['nav-dashboard', 'nav-my-portal', 'nav-chat', 'nav-transport-overview', 'nav-transport', 'nav-newtransport'],
    DJIBOUTI: ['nav-dashboard', 'nav-my-portal', 'nav-chat', 'nav-dj', 'nav-shipment', 'nav-transport-overview', 'nav-transport', 'nav-newtransport']
  };

  const allowed = roleAllowedNavs[roleCode] !== undefined ? roleAllowedNavs[roleCode] : null;

  // 1. Toggle sidebar nav items
  document.querySelectorAll('.sidebar-nav-item').forEach(el => {
    if (!allowed) {
      el.classList.remove('hidden');
    } else {
      el.classList.toggle('hidden', !allowed.includes(el.id));
    }
  });

  // 2. Hide empty group headers and trees
  document.querySelectorAll('.sidebar-group-header').forEach(gh => {
    const tree = gh.nextElementSibling;
    if (tree && tree.classList.contains('sidebar-tree')) {
      const visibleItems = tree.querySelectorAll('.sidebar-nav-item:not(.hidden)');
      gh.classList.toggle('hidden', visibleItems.length === 0);
      tree.classList.toggle('hidden', visibleItems.length === 0);
    }
  });

  // 3. Hide empty section subheads
  document.querySelectorAll('.sidebar-subhead').forEach(sh => {
    let sibling = sh.nextElementSibling;
    let hasVisibleNav = false;
    while (sibling && !sibling.classList.contains('sidebar-subhead')) {
      if (sibling.classList.contains('sidebar-nav-item') && !sibling.classList.contains('hidden')) {
        hasVisibleNav = true;
        break;
      }
      if (sibling.classList.contains('sidebar-group-header') && !sibling.classList.contains('hidden')) {
        hasVisibleNav = true;
        break;
      }
      if (sibling.classList.contains('sidebar-tree')) {
        const visibleInTree = sibling.querySelectorAll('.sidebar-nav-item:not(.hidden)');
        if (visibleInTree.length > 0) {
          hasVisibleNav = true;
          break;
        }
      }
      sibling = sibling.nextElementSibling;
    }
    sh.classList.toggle('hidden', !hasVisibleNav);
  });

  checkChatUnreadBadge();
  startChatPolling();
  loadRemindersData(false);
  startRemindersPolling();
}

function toggleProfileMenu() {
  const menu = document.getElementById('profileDropdownMenu');
  if (menu) menu.classList.toggle('hidden');
}

document.addEventListener('click', (e) => {
  const wrap = document.getElementById('profileMenuWrap');
  const menu = document.getElementById('profileDropdownMenu');
  if (wrap && menu && !wrap.contains(e.target)) {
    menu.classList.add('hidden');
  }
});

function openChangePasswordModal() {
  const menu = document.getElementById('profileDropdownMenu');
  if (menu) menu.classList.add('hidden');
  const lbl = document.getElementById('chgPwdUserLabel');
  if (lbl && currentStaffUser) {
    lbl.textContent = `Account: ${currentStaffUser.displayName || currentStaffUser.username} (${currentStaffUser.role || 'ADMIN'})`;
  }
  ['chgPwdCurrent', 'chgPwdNew', 'chgPwdConfirm'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const errEl = document.getElementById('chgPwdError');
  if (errEl) errEl.classList.add('hidden');
  openModal('modalChangePassword');
}

async function submitChangePassword() {
  const currentPassword = document.getElementById('chgPwdCurrent')?.value || '';
  const newPassword = document.getElementById('chgPwdNew')?.value || '';
  const confirmPassword = document.getElementById('chgPwdConfirm')?.value || '';
  const errEl = document.getElementById('chgPwdError');
  if (errEl) errEl.classList.add('hidden');

  if (newPassword !== confirmPassword) {
    if (errEl) {
      errEl.textContent = 'New password and confirmation do not match.';
      errEl.classList.remove('hidden');
    }
    return;
  }

  try {
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: currentStaffUser?.username || 'admin',
        currentPassword,
        newPassword
      })
    });
    const data = await res.json();
    if (!res.ok) {
      if (errEl) {
        errEl.textContent = data.error || 'Failed to update password.';
        errEl.classList.remove('hidden');
      }
      return;
    }
    closeModal('modalChangePassword');
    alert('✅ Password updated successfully!');
  } catch (err) {
    if (errEl) {
      errEl.textContent = 'Network error while updating password.';
      errEl.classList.remove('hidden');
    }
  }
}

function logoutStaffUser() {
  const menu = document.getElementById('profileDropdownMenu');
  if (menu) menu.classList.add('hidden');
  localStorage.removeItem('nohada_staff_user');
  sessionStorage.removeItem('nohada_staff_user');
  localStorage.removeItem('nohada_jwt_token');
  sessionStorage.removeItem('nohada_jwt_token');
  currentStaffUser = null;
  const gate = document.getElementById('loginGateScreen');
  if (gate) {
    gate.classList.remove('hidden');
    refreshIcons();
  }
}

// =============================================================================
// INTER-OFFICE INTERNAL STAFF MESSENGER LOGIC
// =============================================================================
let chatActiveRecipient = 'all';
let chatActiveRecipientName = '#general-office';
let chatActiveRecipientRole = 'Office Channel';
let chatPendingAttachment = null;
let chatPollingTimer = null;

async function loadChatView() {
  await fetchStaffUsersForChat();
  renderStaffDirectory();
  await loadChatMessages();
  startChatPolling();
}

async function fetchStaffUsersForChat() {
  try {
    const res = await fetch('/api/admin/roles');
    const data = await res.json();
    if (data.success) {
      systemUsersData = data.users || [];
    }
  } catch (err) {
    console.error('Failed to fetch staff directory for chat:', err);
  }
}

let chatUnreadBySenderMap = {};

function renderStaffDirectory() {
  const container = document.getElementById('chatStaffDirectoryList');
  if (!container) return;

  const currentUsername = (currentStaffUser?.username || 'admin').toLowerCase();
  const currentRole = (currentStaffUser?.role || 'ADMIN').toUpperCase();

  const rolePillStyles = {
    ADMIN: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    RECEPTION: 'bg-sky-100 text-sky-800 border-sky-200',
    OPERATIONS: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    HR: 'bg-amber-100 text-amber-800 border-amber-200',
    FINANCE: 'bg-teal-100 text-teal-800 border-teal-200',
    TRANSPORT: 'bg-rose-100 text-rose-800 border-rose-200',
    DJIBOUTI: 'bg-sky-100 text-sky-800 border-sky-200'
  };

  const userList = Array.isArray(systemUsersData) ? systemUsersData : [];

  const allDeptChannels = [
    { id: 'all', name: '#general-office', role: 'Office Channel', allowedRole: null },
    { id: 'channel-operations', name: '#operations-team', role: 'OPERATIONS', allowedRole: 'OPERATIONS' },
    { id: 'channel-finance', name: '#finance-team', role: 'FINANCE', allowedRole: 'FINANCE' },
    { id: 'channel-hr', name: '#hr-team', role: 'HR', allowedRole: 'HR' },
    { id: 'channel-transport', name: '#transport-team', role: 'TRANSPORT', allowedRole: 'TRANSPORT' },
    { id: 'channel-reception', name: '#reception-team', role: 'RECEPTION', allowedRole: 'RECEPTION' }
  ];

  const allowedDeptChannels = allDeptChannels.filter(ch => {
    if (currentRole === 'ADMIN' || ch.allowedRole === null || ch.allowedRole === currentRole) {
      return true;
    }
    return false;
  });

  let html = `
    <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 pt-1 pb-1">Department Channels</div>
  `;

  allowedDeptChannels.forEach(ch => {
    const isActive = chatActiveRecipient.toLowerCase() === ch.id.toLowerCase();
    const unreadCount = Number(chatUnreadBySenderMap[ch.id.toLowerCase()] || 0);

    html += `
      <div onclick="selectChatRecipient('${ch.id}', '${ch.name}', '${ch.role}')" class="p-2 rounded-xl border ${isActive ? 'bg-[#0F2C59] text-white border-[#0F2C59] shadow-sm' : 'bg-white border-slate-200 text-slate-900 hover:border-sky-300'} cursor-pointer transition flex items-center justify-between">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-7 h-7 rounded-lg ${isActive ? 'bg-amber-400 text-slate-900' : 'bg-slate-100 text-slate-700'} font-black text-xs flex items-center justify-center shrink-0">#</div>
          <div class="min-w-0">
            <div class="font-bold text-xs truncate">${ch.name}</div>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          ${unreadCount > 0 ? `<span class="px-2 py-0.5 rounded-full bg-rose-500 text-white font-black text-[10px] shadow-xs animate-bounce">${unreadCount}</span>` : ''}
          <span class="w-2 h-2 rounded-full bg-emerald-400 shrink-0"></span>
        </div>
      </div>
    `;
  });

  html += `
    <div class="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 pt-3 pb-1">Direct Messages (Staff Members)</div>
  `;

  userList.forEach(u => {
    if (u.username.toLowerCase() === currentUsername) return;

    const isActive = chatActiveRecipient.toLowerCase() === u.username.toLowerCase();
    const roleCode = (u.role || 'ADMIN').toUpperCase();
    const style = rolePillStyles[roleCode] || 'bg-slate-100 text-slate-800 border-slate-200';
    const initial = (u.displayName || u.username).charAt(0).toUpperCase();
    const unreadCount = Number(chatUnreadBySenderMap[u.username.toLowerCase()] || 0);

    html += `
      <div onclick="selectChatRecipient('${u.username}', '${escapeHtml(u.displayName || u.username)}', '${roleCode}')" class="p-2.5 rounded-xl border ${isActive ? 'bg-[#0F2C59] text-white border-[#0F2C59] shadow-sm' : 'bg-white border-slate-200 text-slate-900 hover:border-sky-300'} cursor-pointer transition flex items-center justify-between">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-8 h-8 rounded-full bg-sky-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
            ${initial}
          </div>
          <div class="min-w-0">
            <div class="font-bold text-xs truncate">${escapeHtml(u.displayName || u.username)}</div>
            <div class="flex items-center gap-1 mt-0.5">
              <span class="px-1.5 py-0.2 rounded text-[9px] font-extrabold ${isActive ? 'bg-white/20 text-white' : style}">${roleCode}</span>
            </div>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          ${unreadCount > 0 ? `<span class="px-2 py-0.5 rounded-full bg-rose-500 text-white font-black text-[10px] shadow-xs animate-pulse">${unreadCount}</span>` : ''}
          <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0"></span>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
}

async function checkChatUnreadBadge() {
  const currentUser = currentStaffUser?.username || 'admin';
  const currentRole = currentStaffUser?.role || '';
  try {
    const res = await fetch(`/api/chat/unread?user=${encodeURIComponent(currentUser)}&role=${encodeURIComponent(currentRole)}`);
    const data = await res.json();
    if (data.success) {
      chatUnreadBySenderMap = data.unreadBySender || {};
      const count = Number(data.unreadCount || 0);
      const sideBadge = document.getElementById('sidebarUnreadBadge');
      const navBadge = document.getElementById('navChatUnreadBadge');

      [sideBadge, navBadge].forEach(b => {
        if (b) {
          if (count > 0) {
            b.textContent = count > 99 ? '99+' : String(count);
            b.classList.remove('hidden');
            b.classList.add('flex');
          } else {
            b.classList.add('hidden');
            b.classList.remove('flex');
          }
        }
      });

      const chatView = document.getElementById('view-chat');
      if (chatView && !chatView.classList.contains('hidden')) {
        renderStaffDirectory();
      }
    }
  } catch (err) {}
}

function filterStaffDirectory() {
  const q = document.getElementById('chatStaffSearch')?.value.toLowerCase().trim() || '';
  document.querySelectorAll('#chatStaffDirectoryList > div').forEach(el => {
    if (!q) {
      el.classList.remove('hidden');
    } else {
      const txt = el.textContent.toLowerCase();
      el.classList.toggle('hidden', !txt.includes(q));
    }
  });
}

function selectChatRecipient(username, displayName, role) {
  chatActiveRecipient = username;
  chatActiveRecipientName = displayName;
  chatActiveRecipientRole = role;

  const headerName = document.getElementById('chatActiveName');
  const headerBadge = document.getElementById('chatActiveRoleBadge');
  const headerSub = document.getElementById('chatActiveSub');
  const avatar = document.getElementById('chatActiveAvatar');

  if (headerName) headerName.textContent = displayName;
  if (headerBadge) headerBadge.textContent = role;
  if (headerSub) headerSub.textContent = username === 'all' ? 'All Staff Direct Broadcast Channel' : `Direct Message Thread (${username})`;
  if (avatar) avatar.textContent = username === 'all' ? '#' : displayName.charAt(0).toUpperCase();

  renderStaffDirectory();
  loadChatMessages();
}

async function loadChatMessages() {
  const currentUser = currentStaffUser?.username || 'admin';
  try {
    const res = await fetch(`/api/chat/messages?recipient=${encodeURIComponent(chatActiveRecipient)}&user=${encodeURIComponent(currentUser)}`);
    const data = await res.json();
    if (data.success) {
      renderChatMessages(data.messages || []);
      await checkChatUnreadBadge();
    }
  } catch (err) {
    console.error('Failed to load chat messages:', err);
  }
}

function refreshChatThread() {
  loadChatMessages();
  showToast('Chat thread refreshed', 'info');
}

function renderChatMessages(messages) {
  const container = document.getElementById('chatMessagesFeed');
  if (!container) return;

  const currentUser = currentStaffUser?.username || 'admin';

  if (messages.length === 0) {
    container.innerHTML = `
      <div class="text-center py-12 text-slate-400 space-y-2">
        <i data-lucide="message-square-dashed" class="w-8 h-8 mx-auto opacity-40"></i>
        <p class="font-bold text-xs">No messages in this thread yet.</p>
        <p class="text-[10px]">Type a direct message below to start collaborating!</p>
      </div>
    `;
    refreshIcons();
    return;
  }

  container.innerHTML = messages.map(m => {
    const isMe = (m.sender || '').toLowerCase() === currentUser.toLowerCase();
    const timeStr = m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'recently';

    const attachmentHtml = m.attachment ? `
      <div class="mt-2 p-2 rounded-lg ${isMe ? 'bg-[#a87400] text-white' : 'bg-slate-100 text-slate-800'} border border-slate-200/40 space-y-1">
        <div class="flex items-center gap-1.5 font-bold text-[11px]">
          <i data-lucide="paperclip" class="w-3.5 h-3.5"></i>
          <span>${escapeHtml(m.attachment.name || 'Attachment')}</span>
        </div>
        ${m.attachment.url && m.attachment.type?.startsWith('image/') ? `
          <img src="${m.attachment.url}" class="max-h-40 rounded border object-contain mt-1">
        ` : ''}
      </div>
    ` : '';

    return `
      <div class="flex flex-col ${isMe ? 'items-end' : 'items-start'} space-y-1">
        <div class="flex items-center gap-1.5 text-[10px] text-slate-400 font-semibold px-1">
          <span>${escapeHtml(m.senderName || m.sender)} (${m.senderRole || 'STAFF'})</span>
          <span>• ${timeStr}</span>
        </div>
        <div class="max-w-[78%] sm:max-w-[65%] p-3 rounded-2xl ${isMe ? 'bg-[#c68a00] text-white rounded-tr-xs shadow-xs' : 'bg-white text-slate-900 border border-slate-200 rounded-tl-xs shadow-2xs'} font-medium text-xs leading-relaxed">
          ${escapeHtml(m.text || '')}
          ${attachmentHtml}
        </div>
      </div>
    `;
  }).join('');

  container.scrollTop = container.scrollHeight;
  refreshIcons();
}

async function sendChatMessage() {
  const input = document.getElementById('chatMessageInput');
  const text = input?.value.trim() || '';

  if (!text && !chatPendingAttachment) return;

  try {
    const res = await fetch('/api/chat/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipient: chatActiveRecipient,
        text,
        attachment: chatPendingAttachment,
        senderUser: currentStaffUser || null
      })
    });
    const data = await res.json();
    if (data.success) {
      if (input) input.value = '';
      clearChatAttachment();
      await loadChatMessages();
    } else {
      showToast(data.error || 'Failed to send message', 'error');
    }
  } catch (err) {
    showToast('Error sending message: ' + err.message, 'error');
  }
}

function handleChatFileSelect(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    chatPendingAttachment = {
      name: file.name,
      type: file.type,
      url: e.target.result
    };
    const bar = document.getElementById('chatAttachmentBar');
    const label = document.getElementById('chatAttachmentLabel');
    if (bar) bar.classList.remove('hidden');
    if (bar) bar.classList.add('flex');
    if (label) label.textContent = `Attached: ${file.name}`;
  };
  reader.readAsDataURL(file);
}

function clearChatAttachment() {
  chatPendingAttachment = null;
  const bar = document.getElementById('chatAttachmentBar');
  const fileInp = document.getElementById('chatFileInput');
  if (bar) bar.classList.add('hidden');
  if (bar) bar.classList.remove('flex');
  if (fileInp) fileInp.value = '';
}

function startChatPolling() {
  if (chatPollingTimer) clearInterval(chatPollingTimer);
  chatPollingTimer = setInterval(async () => {
    await checkChatUnreadBadge();
    const chatView = document.getElementById('view-chat');
    if (chatView && !chatView.classList.contains('hidden')) {
      await loadChatMessages();
    }
  }, 3000);
}

// =============================================================================
// ROLES & PERMISSIONS MANAGEMENT LOGIC
// =============================================================================
async function loadRolesView() {
  try {
    const res = await fetch('/api/admin/roles');
    const data = await res.json();
    if (data.success) {
      systemRolesData = data.roles || [];
      systemRolesList = systemRolesData;
      systemUsersData = data.users || [];
      renderRolesTable();
      renderHrRolesDefinitionsTable();
      applyStaffSessionUI();
    }
  } catch (err) {
    console.error('Failed to load roles:', err);
  }
}

async function loadHrRolesView() {
  await loadRolesView();
}

function renderHrRolesDefinitionsTable() {
  const head = document.getElementById('hrRolesDefHead');
  const body = document.getElementById('hrRolesDefBody');
  const total = systemRolesData.length;
  const sysCnt = systemRolesData.filter(r => r.isSystem).length;
  const custCnt = systemRolesData.filter(r => !r.isSystem).length;
  if (document.getElementById('hrRoleKpiTotal')) document.getElementById('hrRoleKpiTotal').textContent = total;
  if (document.getElementById('hrRoleKpiSystem')) document.getElementById('hrRoleKpiSystem').textContent = sysCnt;
  if (document.getElementById('hrRoleKpiCustom')) document.getElementById('hrRoleKpiCustom').textContent = custCnt;

  if (!head || !body) return;
  head.innerHTML = `<tr><th>Role Code</th><th>Display Name</th><th>Type</th><th class="text-center">Modules Allowed</th><th class="text-right">Actions</th></tr>`;
  body.innerHTML = systemRolesData.length === 0
    ? `<tr><td colspan="5" class="py-8 text-center text-slate-400">No roles configured.</td></tr>`
    : systemRolesData.map(r => {
      const modCount = r.permissions === null ? 'All Modules' : `${(r.permissions || []).length} Module(s)`;
      return `<tr class="hover:bg-slate-50">
        <td class="font-mono font-bold text-[#0284c7]">${escapeHtml(r.code)}</td>
        <td class="font-bold text-slate-900">${escapeHtml(formatTitleCase(r.name || r.code))}</td>
        <td>${r.isSystem ? '<span class="px-2 py-0.5 rounded border border-sky-200 bg-sky-50 text-[#0284c7] text-[10px] font-bold">System Role</span>' : '<span class="px-2 py-0.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-700 text-[10px] font-bold">Custom Role</span>'}</td>
        <td class="text-center font-semibold text-slate-700">${modCount}</td>
        <td class="text-right whitespace-nowrap space-x-2">
          ${r.isSystem ? '<span class="text-slate-400 text-[10px] font-semibold">Locked</span>' : `<button type="button" onclick="editCustomRole('${escapeHtml(r.code)}')" class="text-[#0284c7] hover:underline font-bold cursor-pointer">Edit</button><button type="button" onclick="deleteCustomRole('${escapeHtml(r.code)}')" class="text-rose-500 hover:underline font-bold cursor-pointer">Delete</button>`}
        </td>
      </tr>`;
    }).join('');
}

function renderRolesTable() {
  const tbody = document.getElementById('rolesTableBody');
  if (!tbody) return;

  const totalEl = document.getElementById('roleStatTotalCount');
  const customEl = document.getElementById('roleStatCustomCount');
  const userEl = document.getElementById('roleStatUserCount');

  if (totalEl) totalEl.textContent = systemRolesData.length;
  if (customEl) customEl.textContent = systemRolesData.filter(r => !r.isSystem).length;
  if (userEl) userEl.textContent = systemUsersData.length;

  if (systemUsersData.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center py-6 text-slate-400">No staff user accounts registered yet.</td></tr>`;
    return;
  }

  const roleDescMap = {
    ADMIN: 'Full System Access',
    RECEPTION: 'Reception Desk & Docs',
    OPERATIONS: 'Job Files & Clearing',
    HR: 'Workforce, Roles & Payroll',
    FINANCE: 'Treasury, CPO & Invoices',
    TRANSPORT: 'Inland Fleet & Waybills',
    DJIBOUTI: 'Djibouti Port & Fleet',
    EMPLOYEE: 'My Portal & Staff Chat'
  };

  tbody.innerHTML = systemUsersData.map(u => {
    const roleCode = (u.role || 'ADMIN').toUpperCase();
    const roleObj = systemRolesData.find(r => r.code === roleCode);
    const pagesDesc = roleDescMap[roleCode] || (roleObj && Array.isArray(roleObj.permissions) ? `${roleObj.permissions.length} Custom Module(s)` : 'Custom Access');

    return `
      <tr class="hover:bg-slate-50 transition">
        <td class="font-bold text-slate-900">
          ${escapeHtml(u.displayName || u.username)}
          ${u.employeeId ? '<span class="ml-1.5 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9.5px] font-bold">HR Linked</span>' : ''}
        </td>
        <td class="font-mono font-bold text-[#0284c7]">${escapeHtml(u.username)}</td>
        <td><span class="px-2.5 py-0.5 rounded border border-sky-200 bg-sky-50 text-[#0284c7] font-bold text-[10px]">${escapeHtml(formatTitleCase(roleCode))}</span></td>
        <td class="text-center text-slate-600 font-medium">${escapeHtml(pagesDesc)}</td>
        <td class="text-right whitespace-nowrap space-x-1.5">
          <button type="button" onclick="openChangeUserRoleModal('${escapeHtml(u.username)}')" class="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-[10.5px] cursor-pointer">Change Role</button>
          <button type="button" onclick="openResetPasswordModal('${escapeHtml(u.username)}')" class="px-2.5 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-[10.5px] border border-amber-300 cursor-pointer">Reset Password</button>
        </td>
      </tr>
    `;
  }).join('');

  refreshIcons();
}

function openChangeUserRoleModal(username) {
  const user = systemUsersData.find(u => u.username.toLowerCase() === username.toLowerCase());
  if (!user) return;
  const opts = systemRolesData.map(r => `<option value="${escapeHtml(r.code)}" ${(user.role || '').toUpperCase() === r.code ? 'selected' : ''}>${escapeHtml(formatTitleCase(r.name || r.code))} (${escapeHtml(r.code)})</option>`).join('');
  const modal = ensureDehabOverlayModal();
  modal.innerHTML = `
    <div class="bg-white rounded-xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden">
      <div class="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h3 class="text-sm font-extrabold text-slate-900">Change Staff Role</h3>
          <p class="text-[11px] text-slate-500">${escapeHtml(user.displayName || user.username)} (@${escapeHtml(user.username)})</p>
        </div>
        <button type="button" onclick="document.getElementById('dehabProfileBadgeModal').classList.add('hidden')" class="text-slate-400 hover:text-slate-700 font-bold text-lg cursor-pointer">&times;</button>
      </div>
      <div class="p-5 space-y-3 text-xs">
        <div>
          <label class="block font-bold mb-1">Assign Role</label>
          <select id="chgUserRoleSelect" class="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white font-semibold">${opts}</select>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="document.getElementById('dehabProfileBadgeModal').classList.add('hidden')" class="px-4 py-2 rounded-lg border border-slate-300 font-bold text-slate-700 cursor-pointer">Cancel</button>
          <button type="button" onclick="submitChangeUserRole('${escapeHtml(user.username)}')" class="px-4 py-2 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold cursor-pointer">Save Role</button>
        </div>
      </div>
    </div>`;
  modal.classList.remove('hidden');
}

async function submitChangeUserRole(username) {
  const role = document.getElementById('chgUserRoleSelect')?.value;
  if (!role) return;
  try {
    const res = await fetch(`/api/admin/users/${encodeURIComponent(username)}/role`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role })
    });
    const data = await res.json();
    if (!res.ok) return alert(data.error || 'Failed to update role');
    document.getElementById('dehabProfileBadgeModal').classList.add('hidden');
    showToast(`✅ Role updated to ${formatTitleCase(role)} for @${username}`, 'success');
    await loadRolesView();
  } catch (err) { alert('Error: ' + err.message); }
}

function openResetPasswordModal(username) {
  const user = systemUsersData.find(u => u.username.toLowerCase() === username.toLowerCase());
  if (!user) return;

  document.getElementById('resetUserUsername').value = user.username;
  document.getElementById('resetUserDisplayName').textContent = user.displayName || user.username;
  document.getElementById('resetUserUsernameLabel').textContent = user.username;
  document.getElementById('resetUserRoleBadge').textContent = user.role || 'ADMIN';
  document.getElementById('resetNewPasswordInput').value = '';

  openModal('modalResetPassword');
}

async function submitAdminResetPassword() {
  const username = document.getElementById('resetUserUsername')?.value;
  const newPassword = document.getElementById('resetNewPasswordInput')?.value.trim();

  if (!username || !newPassword) {
    showToast('Please enter a valid new password', 'warning');
    return;
  }

  try {
    const res = await fetch(`/api/admin/users/${encodeURIComponent(username)}/password`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newPassword })
    });
    const data = await res.json();
    if (data.success) {
      closeModal('modalResetPassword');
      showToast(`Password updated for user "${username}"!`, 'success');
    } else {
      showToast(data.error || 'Failed to reset password', 'error');
    }
  } catch (err) {
    showToast('Error resetting password: ' + err.message, 'error');
  }
}

function openCreateRoleModal() {
  document.getElementById('roleModalTitle').textContent = 'Create Custom Role & Permissions';
  document.getElementById('roleEditingCode').value = '';
  document.getElementById('roleFormName').value = '';
  document.getElementById('roleFormCode').value = '';
  document.getElementById('roleFormCode').readOnly = false;
  document.querySelectorAll('.role-perm-cb').forEach(cb => cb.checked = false);
  openModal('modalCreateRole');
}

function openCreateUserModal() {
  document.getElementById('userFormDisplayName').value = '';
  document.getElementById('userFormUsername').value = '';
  document.getElementById('userFormPassword').value = '';
  openModal('modalCreateUser');
}

function editCustomRole(code) {
  const role = systemRolesData.find(r => r.code === code);
  if (!role || role.isSystem) return;

  document.getElementById('roleModalTitle').textContent = `Edit Custom Role: ${role.name}`;
  document.getElementById('roleEditingCode').value = role.code;
  document.getElementById('roleFormName').value = role.name;
  document.getElementById('roleFormCode').value = role.code;
  document.getElementById('roleFormCode').readOnly = true;

  const perms = role.permissions || [];
  document.querySelectorAll('.role-perm-cb').forEach(cb => {
    cb.checked = perms.includes(cb.value);
  });

  openModal('modalCreateRole');
}

async function deleteCustomRole(code) {
  const role = systemRolesData.find(r => r.code === code);
  if (!role || role.isSystem) return;

  if (!confirm(`Are you sure you want to delete the custom role "${role.name}"?`)) return;

  try {
    const res = await fetch(`/api/admin/roles/${code}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      showToast(`Role ${role.name} deleted successfully`, 'success');
      loadRolesView();
    } else {
      showToast(data.error || 'Failed to delete role', 'error');
    }
  } catch (err) {
    showToast('Failed to delete role: ' + err.message, 'error');
  }
}

async function saveCustomRole() {
  const name = document.getElementById('roleFormName')?.value.trim() || '';
  const code = document.getElementById('roleFormCode')?.value.trim() || '';
  const editingCode = document.getElementById('roleEditingCode')?.value || '';

  if (!name || !code) {
    showToast('Please enter both Role Name and Role Code', 'warning');
    return;
  }

  const selectedPerms = [];
  document.querySelectorAll('.role-perm-cb:checked').forEach(cb => {
    selectedPerms.push(cb.value);
  });

  try {
    const res = await fetch('/api/admin/roles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: editingCode || code,
        name,
        permissions: selectedPerms
      })
    });
    const data = await res.json();
    if (data.success) {
      closeModal('modalCreateRole');
      showToast(`Custom Role "${name}" saved successfully!`, 'success');
      loadRolesView();
    } else {
      showToast(data.error || 'Failed to save role', 'error');
    }
  } catch (err) {
    showToast('Error saving role: ' + err.message, 'error');
  }
}

async function saveStaffUser() {
  const displayName = document.getElementById('userFormDisplayName')?.value.trim() || '';
  const username = document.getElementById('userFormUsername')?.value.trim() || '';
  const password = document.getElementById('userFormPassword')?.value || '';
  const role = document.getElementById('userFormRoleSelect')?.value || 'ADMIN';

  if (!displayName || !username || !password) {
    showToast('Please fill in Display Name, Username, and Password', 'warning');
    return;
  }

  try {
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, displayName, role })
    });
    const data = await res.json();
    if (data.success) {
      closeModal('modalCreateUser');
      showToast(`Staff Account "${displayName}" created successfully!`, 'success');
      loadRolesView();
    } else {
      showToast(data.error || 'Failed to create staff account', 'error');
    }
  } catch (err) {
    showToast('Error creating user: ' + err.message, 'error');
  }
}

function fillGateLogin(u, p) {
  document.getElementById('gateUsernameInput').value = u;
  document.getElementById('gatePasswordInput').value = p;
  const errEl = document.getElementById('gateLoginError');
  if (errEl) errEl.classList.add('hidden');
}

function toggleGatePassword() {
  const inp = document.getElementById('gatePasswordInput');
  if (!inp) return;
  inp.type = inp.type === 'password' ? 'text' : 'password';
}

let loginDarkMode = false;
function toggleLoginTheme() {
  loginDarkMode = !loginDarkMode;
  const panel = document.getElementById('loginRightPanel');
  const card = document.getElementById('loginCardBox');
  const header = document.getElementById('loginCardHeader');
  const title = document.getElementById('loginCardTitle');
  const btn = document.getElementById('loginThemeToggleBtn');
  const icon = document.getElementById('loginThemeIcon');
  const userInp = document.getElementById('gateUsernameInput');
  const passInp = document.getElementById('gatePasswordInput');
  const labels = [document.getElementById('loginUserLabel'), document.getElementById('loginPassLabel'), document.getElementById('loginRememberLabel')];

  if (loginDarkMode) {
    if (panel) panel.className = 'bg-[#08101d] text-white flex flex-col justify-between p-6 sm:p-10 min-h-[420px] lg:min-h-screen transition-colors duration-200';
    if (card) card.className = 'bg-[#0f1b2e] border border-slate-700/80 rounded-xl p-7 shadow-2xl w-full max-w-md mx-auto my-auto transition-colors duration-200';
    if (header) header.className = 'flex items-center gap-3 pb-4 border-b border-slate-700/60 mb-5';
    if (title) title.className = 'text-base font-bold text-white';
    if (btn) btn.className = 'w-9 h-9 rounded-lg border border-slate-700 bg-slate-900 text-amber-400 hover:bg-slate-800 flex items-center justify-center shadow-2xs transition cursor-pointer';
    if (icon) icon.setAttribute('data-lucide', 'sun');
    labels.forEach(l => { if (l) { l.classList.remove('text-slate-700', 'text-slate-600'); l.classList.add('text-slate-300'); } });
    [userInp, passInp].forEach(i => { if (i) i.className = 'w-full bg-[#16243b] border border-slate-700 rounded-lg pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-400 focus:ring-1 focus:ring-sky-400'; });
  } else {
    if (panel) panel.className = 'bg-slate-50 text-slate-900 flex flex-col justify-between p-6 sm:p-10 min-h-[420px] lg:min-h-screen transition-colors duration-200';
    if (card) card.className = 'bg-white border border-slate-200 rounded-xl p-7 shadow-lg w-full max-w-md mx-auto my-auto transition-colors duration-200';
    if (header) header.className = 'flex items-center gap-3 pb-4 border-b border-slate-100 mb-5';
    if (title) title.className = 'text-base font-bold text-slate-900';
    if (btn) btn.className = 'w-9 h-9 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 flex items-center justify-center shadow-2xs transition cursor-pointer';
    if (icon) icon.setAttribute('data-lucide', 'moon');
    if (labels[0]) { labels[0].classList.remove('text-slate-300'); labels[0].classList.add('text-slate-700'); }
    if (labels[1]) { labels[1].classList.remove('text-slate-300'); labels[1].classList.add('text-slate-700'); }
    if (labels[2]) { labels[2].classList.remove('text-slate-300'); labels[2].classList.add('text-slate-600'); }
    [userInp, passInp].forEach(i => { if (i) i.className = 'w-full bg-slate-50 border border-slate-200 rounded-lg pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0284c7] focus:ring-1 focus:ring-[#0284c7]'; });
  }
  refreshIcons();
}

async function submitGateLogin() {
  const username = document.getElementById('gateUsernameInput')?.value.trim() || '';
  const password = document.getElementById('gatePasswordInput')?.value || '';
  const remember = Boolean(document.getElementById('gateRememberInput')?.checked);
  const errEl = document.getElementById('gateLoginError');
  if (errEl) errEl.classList.add('hidden');

  if (!username || !password) {
    if (errEl) {
      errEl.textContent = 'Enter username and password';
      errEl.classList.remove('hidden');
    }
    return;
  }

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) {
      if (errEl) {
        errEl.textContent = data.error || 'Invalid credentials';
        errEl.classList.remove('hidden');
      }
      return;
    }

    currentStaffUser = data.user;
    if (data.token) {
      if (remember) {
        localStorage.setItem('nohada_jwt_token', data.token);
        sessionStorage.removeItem('nohada_jwt_token');
      } else {
        sessionStorage.setItem('nohada_jwt_token', data.token);
        localStorage.removeItem('nohada_jwt_token');
      }
    }

    if (remember) {
      localStorage.setItem('nohada_staff_user', JSON.stringify(currentStaffUser));
      sessionStorage.removeItem('nohada_staff_user');
    } else {
      sessionStorage.setItem('nohada_staff_user', JSON.stringify(currentStaffUser));
      localStorage.removeItem('nohada_staff_user');
    }

    const gate = document.getElementById('loginGateScreen');
    if (gate) gate.classList.add('hidden');
    applyStaffSessionUI();
    if ((currentStaffUser.role || '').toUpperCase() === 'EMPLOYEE') {
      switchView('my-portal');
    } else {
      switchView('dashboard');
      loadDashboardData();
    }
  } catch (err) {
    console.error(err);
    if (errEl) {
      errEl.textContent = 'Network error';
      errEl.classList.remove('hidden');
    }
  }
}

function logoutStaff() {
  currentStaffUser = null;
  localStorage.removeItem('nohada_staff_user');
  sessionStorage.removeItem('nohada_staff_user');
  localStorage.removeItem('nohada_jwt_token');
  sessionStorage.removeItem('nohada_jwt_token');

  const gate = document.getElementById('loginGateScreen');
  if (gate) {
    document.getElementById('gateUsernameInput').value = '';
    document.getElementById('gatePasswordInput').value = '';
    const errEl = document.getElementById('gateLoginError');
    if (errEl) errEl.classList.add('hidden');
    gate.classList.remove('hidden');
    refreshIcons();
  }
}

function openLoginModal() {
  document.getElementById('loginUsernameInput').value = '';
  document.getElementById('loginPasswordInput').value = '';
  document.getElementById('modalStaffLogin').classList.remove('hidden');
  refreshIcons();
}

function fillDemoLogin(u, p) {
  document.getElementById('loginUsernameInput').value = u;
  document.getElementById('loginPasswordInput').value = p;
}

async function submitStaffLogin() {
  const username = document.getElementById('loginUsernameInput')?.value.trim() || '';
  const password = document.getElementById('loginPasswordInput')?.value || '';
  if (!username || !password) {
    alert('Please enter username and password');
    return;
  }

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || 'Invalid credentials');
      return;
    }
    currentStaffUser = data.user;
    localStorage.setItem('nohada_staff_user', JSON.stringify(currentStaffUser));
    applyStaffSessionUI();
    closeModal('modalStaffLogin');
    switchView('dashboard');
  } catch (err) {
    console.error(err);
    alert('Login error');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initStaffSession();
});

let activeReportPeriod = 'monthly';
let cachedReportData = null;

function initReportDateDefaults() {
  const today = new Date().toISOString().split('T')[0];
  const month = today.slice(0, 7);
  const year = today.slice(0, 4);
  const weekAgo = new Date(Date.now() - 6 * 86400000).toISOString().split('T')[0];

  const singleEl = document.getElementById('repSingleDate');
  if (singleEl && !singleEl.value) singleEl.value = today;
  const monthEl = document.getElementById('repMonthInput');
  if (monthEl && !monthEl.value) monthEl.value = month;
  const yearEl = document.getElementById('repYearSelect');
  if (yearEl && !yearEl.value) yearEl.value = year;
  const fromEl = document.getElementById('repFromDate');
  if (fromEl && !fromEl.value) fromEl.value = weekAgo;
  const toEl = document.getElementById('repToDate');
  if (toEl && !toEl.value) toEl.value = today;
}

function setReportPeriod(period) {
  activeReportPeriod = period;
  initReportDateDefaults();

  ['daily', 'weekly', 'monthly', 'yearly', 'custom', 'all'].forEach(p => {
    const btn = document.getElementById(`repPeriodBtn-${p}`);
    if (btn) {
      btn.className = p === period
        ? 'px-3 py-1.5 rounded-md bg-[#0284c7] text-white font-bold shadow-2xs cursor-pointer'
        : 'px-3 py-1.5 rounded-md text-slate-600 hover:bg-slate-200 font-bold cursor-pointer';
    }
  });

  document.getElementById('repDailyWrap')?.classList.toggle('hidden', period !== 'daily' && period !== 'weekly');
  document.getElementById('repMonthlyWrap')?.classList.toggle('hidden', period !== 'monthly');
  document.getElementById('repYearlyWrap')?.classList.toggle('hidden', period !== 'yearly');
  document.getElementById('repCustomWrap')?.classList.toggle('hidden', period !== 'custom');

  loadReportsView();
}

function switchAnalyticsTab(tab) {
  ['overview', 'financial', 'operations', 'exports'].forEach(t => {
    document.getElementById(`anPane-${t}`)?.classList.toggle('hidden', t !== tab);
    const btn = document.getElementById(`anTabBtn-${t}`);
    if (btn) {
      btn.className = t === tab
        ? 'px-3.5 py-1.5 rounded-md bg-white text-slate-900 font-bold shadow-2xs cursor-pointer'
        : 'px-3.5 py-1.5 rounded-md text-slate-600 hover:text-slate-900 font-semibold cursor-pointer';
    }
  });
}

async function loadReportsView() {
  initReportDateDefaults();
  const params = new URLSearchParams();
  params.set('period', activeReportPeriod);

  if (activeReportPeriod === 'daily' || activeReportPeriod === 'weekly') {
    const d = document.getElementById('repSingleDate')?.value;
    if (d) params.set('date', d);
  } else if (activeReportPeriod === 'monthly') {
    const m = document.getElementById('repMonthInput')?.value;
    if (m) params.set('month', m);
  } else if (activeReportPeriod === 'yearly') {
    const y = document.getElementById('repYearSelect')?.value;
    if (y) params.set('year', y);
  } else if (activeReportPeriod === 'custom') {
    const from = document.getElementById('repFromDate')?.value;
    const to = document.getElementById('repToDate')?.value;
    if (from) params.set('from', from);
    if (to) params.set('to', to);
  }

  try {
    const res = await fetch(`/api/admin/reports?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to load reports');
    const data = await res.json();
    cachedReportData = data;
    const k = data.kpis || {};
    const fmt = (v) => `${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;

    // Header badge & timestamp
    const badgeEl = document.getElementById('repActivePeriodBadge');
    if (badgeEl) badgeEl.textContent = data.periodLabel || activeReportPeriod.toUpperCase();
    const updEl = document.getElementById('repLastUpdatedLabel');
    if (updEl) updEl.textContent = `Live snapshot: ${data.periodLabel || ''} · Updated ${new Date(data.generatedAt || Date.now()).toLocaleTimeString()}`;

    // 6 KPI Cards
    if (document.getElementById('repKpiJobs')) document.getElementById('repKpiJobs').textContent = k.totalJobs || 0;
    if (document.getElementById('repKpiJobsSub')) document.getElementById('repKpiJobsSub').textContent = `${k.clearedJobsCount || 0} Cleared · ${k.inTransitJobsCount || 0} Transit · ${k.totalContainers || 0} Ctr`;
    if (document.getElementById('repKpiDeposits')) document.getElementById('repKpiDeposits').textContent = fmt(k.totalDeposits);
    if (document.getElementById('repKpiDepositsSub')) document.getElementById('repKpiDepositsSub').textContent = `Cash: ${(k.operatingCash || 0).toLocaleString('en-US')} · CPO: ${(k.cpoDeposits || 0).toLocaleString('en-US')}`;
    if (document.getElementById('repKpiExpenses')) document.getElementById('repKpiExpenses').textContent = fmt(k.totalJobExpenses);
    if (document.getElementById('repKpiExpensesSub')) document.getElementById('repKpiExpensesSub').textContent = `${k.expensesCount || 0} expense entries`;
    if (document.getElementById('repKpiRevenue')) document.getElementById('repKpiRevenue').textContent = fmt(k.totalServiceRevenue);
    if (document.getElementById('repKpiRevenueSub')) document.getElementById('repKpiRevenueSub').textContent = `S. Charge + Office Fee`;
    if (document.getElementById('repKpiFreight')) document.getElementById('repKpiFreight').textContent = fmt(k.totalFreight);
    if (document.getElementById('repKpiFreightSub')) document.getElementById('repKpiFreightSub').textContent = `${k.paidTrucksCount || 0} Paid · ${k.unpaidTrucksCount || 0} Unpaid (${k.overdueCount || 0} Red)`;
    if (document.getElementById('repKpiNetProfit')) {
      const pEl = document.getElementById('repKpiNetProfit');
      pEl.textContent = fmt(k.estimatedNetProfit);
      pEl.className = `text-lg font-bold tabular-nums ${Number(k.estimatedNetProfit || 0) < 0 ? 'text-rose-700' : 'text-emerald-700'}`;
    }
    if (document.getElementById('repKpiProfitSub')) document.getElementById('repKpiProfitSub').textContent = `GEBI: ${(k.pettyGebi || 0).toLocaleString('en-US')} · WOCHI: ${(k.pettyWochi || 0).toLocaleString('en-US')}`;

    // Tab 1: Trend Chart (Deposits vs Expenses)
    const trendWrap = document.getElementById('repTrendChartWrap');
    if (trendWrap) {
      const trend = data.trend || [];
      if (trend.length === 0) {
        trendWrap.innerHTML = `<div class="py-12 text-center text-xs text-slate-400">No cashflow activity recorded in ${escapeHtml(data.periodLabel || 'this period')}.</div>`;
      } else {
        const maxVal = Math.max(...trend.map(t => Math.max(Number(t.deposits || 0), Number(t.expenses || 0))), 1);
        trendWrap.innerHTML = `
          <div class="h-48 flex items-end justify-around gap-2 pt-4 pb-2 border-b border-slate-200 overflow-x-auto">
            ${trend.map(t => {
              const dPct = t.deposits > 0 ? Math.max(6, Math.round((t.deposits / maxVal) * 100)) : 2;
              const ePct = t.expenses > 0 ? Math.max(6, Math.round((t.expenses / maxVal) * 100)) : 2;
              return `
                <div class="flex flex-col items-center gap-1 h-full justify-end min-w-[44px] flex-1">
                  <div class="flex items-end gap-1 h-full w-full justify-center">
                    <div class="w-3 sm:w-4 bg-[#0284c7] rounded-t" style="height:${dPct}%" title="Deposits: ${fmt(t.deposits)}"></div>
                    <div class="w-3 sm:w-4 bg-rose-500 rounded-t" style="height:${ePct}%" title="Expenses: ${fmt(t.expenses)}"></div>
                  </div>
                </div>`;
            }).join('')}
          </div>
          <div class="flex justify-around gap-2 pt-2 text-[10px] font-semibold text-slate-500 overflow-x-auto">
            ${trend.map(t => `<div class="min-w-[44px] flex-1 text-center truncate">${escapeHtml(String(t.label).slice(5) || t.label)}</div>`).join('')}
          </div>`;
      }
    }

    // Tab 1: Expense by Category
    const expCatBody = document.getElementById('repExpCatBody');
    if (expCatBody) {
      const cats = data.expensesByCategory || [];
      expCatBody.innerHTML = cats.length === 0
        ? `<tr><td colspan="3" class="py-6 text-center text-slate-400">No expenses in this period.</td></tr>`
        : cats.map(c => `
          <tr class="hover:bg-slate-50">
            <td class="font-bold text-slate-800">${escapeHtml(c.category)}</td>
            <td class="text-center text-slate-500 font-semibold">${c.count}</td>
            <td class="text-right font-bold text-rose-700 tabular-nums">${fmt(c.amount)}</td>
          </tr>`).join('');
    }

    // Tab 1: Port, Agent & Deposited By Breakdown
    const paWrap = document.getElementById('repPortAgentWrap');
    if (paWrap) {
      const ports = data.byPort || [];
      const agents = data.byAgent || [];
      const depBys = data.byDepositedBy || [];
      paWrap.innerHTML = `
        <div>
          <div class="text-[11px] font-bold uppercase text-slate-500 mb-2">By Dry Port</div>
          <div class="flex flex-wrap gap-2">
            ${ports.length ? ports.map(p => `<span class="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 font-bold text-slate-700">${escapeHtml(p.port)}: <span class="text-[#0284c7]">${p.count}</span></span>`).join('') : '<span class="text-slate-400">—</span>'}
          </div>
        </div>
        <div>
          <div class="text-[11px] font-bold uppercase text-slate-500 mb-2">By Djibouti Transit Agent</div>
          <div class="space-y-1.5">
            ${agents.length ? agents.map(a => `
              <div class="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
                <span class="font-bold text-slate-800">${escapeHtml(a.agent)} <span class="text-slate-400 font-normal">(${a.count} files)</span></span>
                <span class="font-mono font-bold text-slate-700">$${Number(a.totalUsd || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} · ${Number(a.totalEtb || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })} ETB</span>
              </div>`).join('') : '<span class="text-slate-400">—</span>'}
          </div>
        </div>
        <div>
          <div class="text-[11px] font-bold uppercase text-slate-500 mb-2">Deposits by Source (Deposited By)</div>
          <div class="space-y-1.5">
            ${depBys.length ? depBys.map(b => `
              <div class="flex items-center justify-between bg-sky-50/60 border border-sky-200/80 rounded-lg px-3 py-1.5">
                <span class="font-bold text-slate-800">${escapeHtml(b.label)}</span>
                <span class="font-bold text-[#0284c7] tabular-nums">${fmt(b.amount)}</span>
              </div>`).join('') : '<span class="text-slate-400">No deposits in this period.</span>'}
          </div>
        </div>`;
    }

    // Tab 2: P&L Table
    const pnlBody = document.getElementById('repPnlBody');
    if (pnlBody) {
      const p = data.pnl || {};
      const rows = [
        { label: 'Agency Service Charge Revenue', cat: 'Income', val: p.serviceRevenue, cls: 'text-emerald-700' },
        { label: 'Office Documentation Fees', cat: 'Income', val: p.officeRevenue, cls: 'text-emerald-700' },
        { label: 'Office Petty Cash (GEBI — Cash In)', cat: 'Income', val: p.pettyGebi, cls: 'text-emerald-700' },
        { label: 'Office Petty Cash (WOCHI — Expenses)', cat: 'Expense', val: -(Number(p.pettyWochi || 0)), cls: 'text-rose-700' },
        { label: 'HR Payroll & Commissions Paid (Total)', cat: 'Info', val: p.totalHrPayrollPaid, cls: 'text-slate-700' },
        { label: 'Unsynced HR Payroll Deducted', cat: 'Expense', val: -(Number(p.unsyncedPayroll || 0)), cls: 'text-rose-700' },
        { label: 'Estimated Net Operating Profit', cat: 'Net Profit', val: p.estimatedNetProfit, cls: Number(p.estimatedNetProfit || 0) < 0 ? 'text-rose-700 font-black' : 'text-emerald-700 font-black' },
        { label: 'Client Deposits Received (Pass-through)', cat: 'Treasury', val: k.totalDeposits, cls: 'text-[#0284c7]' },
        { label: 'Held CPO Guarantees (Period)', cat: 'Liability', val: k.heldCpoTotal, cls: 'text-amber-700' },
        { label: 'Client Disbursed Expenses (Pass-through)', cat: 'Treasury', val: k.totalJobExpenses, cls: 'text-rose-700' },
        { label: 'Client Outstanding Receivables', cat: 'Receivable', val: k.totalClientOutstanding, cls: 'text-rose-700' }
      ];
      pnlBody.innerHTML = rows.map(r => `
        <tr class="hover:bg-slate-50">
          <td class="font-bold text-slate-800">${r.label}</td>
          <td><span class="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">${r.cat}</span></td>
          <td class="text-right font-bold tabular-nums ${r.cls}">${fmt(r.val)}</td>
        </tr>`).join('');
    }

    // Tab 2: Deposits Log
    const depLogBody = document.getElementById('repDepositsLogBody');
    if (depLogBody) {
      const deps = data.depositsList || [];
      depLogBody.innerHTML = deps.length === 0
        ? `<tr><td colspan="7" class="py-6 text-center text-slate-400">No deposits recorded in this period.</td></tr>`
        : deps.map(d => `
          <tr class="hover:bg-slate-50">
            <td class="whitespace-nowrap font-semibold text-slate-700">${escapeHtml(d.date)}</td>
            <td class="font-bold text-[#0284c7]">${escapeHtml(d.fileRefNumber)}</td>
            <td>${escapeHtml(d.consigneeName)}</td>
            <td><div class="font-semibold">${escapeHtml(d.bank)}</div><div class="text-[10px] text-sky-700 font-semibold">${escapeHtml(d.depositedBy)}</div></td>
            <td><span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${d.category === 'GUARANTEE_CPO' ? 'bg-amber-50 text-amber-700' : 'bg-sky-50 text-[#0284c7]'}">${d.category === 'GUARANTEE_CPO' ? 'CPO' : 'CASH'}</span></td>
            <td><span class="text-[10px] font-bold text-slate-600">${escapeHtml(d.status)}</span></td>
            <td class="text-right font-bold tabular-nums">${fmt(d.amount)}</td>
          </tr>`).join('');
    }

    // Tab 2: Expenses Log
    const expLogBody = document.getElementById('repExpensesLogBody');
    if (expLogBody) {
      const exps = data.expensesList || [];
      expLogBody.innerHTML = exps.length === 0
        ? `<tr><td colspan="6" class="py-6 text-center text-slate-400">No expenses recorded in this period.</td></tr>`
        : exps.map(e => `
          <tr class="hover:bg-slate-50">
            <td class="whitespace-nowrap font-semibold text-slate-700">${escapeHtml(e.date)}</td>
            <td class="font-bold text-[#0284c7]">${escapeHtml(e.fileRefNumber)}</td>
            <td><span class="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">${escapeHtml(e.category)}</span></td>
            <td>${escapeHtml(e.description)}</td>
            <td>${escapeHtml(e.paidTo || '—')}</td>
            <td class="text-right font-bold text-rose-700 tabular-nums">${fmt(e.amount)}</td>
          </tr>`).join('');
    }

    // Tab 3: Jobs Table
    const jobsBody = document.getElementById('repJobsTableBody');
    if (jobsBody) {
      const jobs = data.jobsList || [];
      jobsBody.innerHTML = jobs.length === 0
        ? `<tr><td colspan="8" class="py-6 text-center text-slate-400">No job files active in this period.</td></tr>`
        : jobs.map(j => `
          <tr class="hover:bg-slate-50">
            <td class="font-bold text-[#0284c7] cursor-pointer hover:underline" onclick="loadJobCockpit('${j.id}')">${escapeHtml(j.fileRefNumber)}</td>
            <td class="font-semibold text-slate-900">${escapeHtml(j.consigneeName)}</td>
            <td>${escapeHtml(j.operationPort)} · <span class="font-semibold text-slate-600">${escapeHtml(j.djAgent)}</span></td>
            <td><span class="px-2 py-0.5 rounded text-[10px] font-bold ${j.status === 'Cleared' ? 'bg-emerald-50 text-emerald-700' : 'bg-sky-50 text-[#0284c7]'}">${escapeHtml(j.status)}</span></td>
            <td class="whitespace-nowrap">${escapeHtml(j.returnDate || '—')}</td>
            <td class="text-right tabular-nums">${fmt(j.totalDeposits)}</td>
            <td class="text-right tabular-nums text-rose-700">${fmt(j.totalExpenses + j.serviceCharge)}</td>
            <td class="text-right font-bold tabular-nums ${j.netBalance < 0 ? 'text-rose-700' : 'text-emerald-700'}">${fmt(j.netBalance)}</td>
          </tr>`).join('');
    }

    // Tab 3: Inland Transport Table
    const trBody = document.getElementById('repTransportTableBody');
    if (trBody) {
      const trs = data.transportList || [];
      trBody.innerHTML = trs.length === 0
        ? `<tr><td colspan="7" class="py-6 text-center text-slate-400">No inland transport dispatches in this period.</td></tr>`
        : trs.map(t => `
          <tr class="hover:bg-slate-50">
            <td><div class="font-bold text-[#0284c7]">${escapeHtml(t.fileRef || 'Unlinked')}</div><div class="font-mono text-[10px] text-slate-600">${escapeHtml(t.truckPlate)}</div></td>
            <td>${escapeHtml(t.ownerName || '—')}</td>
            <td>${escapeHtml(t.placeOfDelivery || '—')}</td>
            <td class="whitespace-nowrap">${escapeHtml(t.docReceivingDate)}</td>
            <td class="whitespace-nowrap font-semibold">${escapeHtml(t.paymentDueDate)}</td>
            <td class="text-right font-bold tabular-nums">${fmt(t.totalFreightEtb)}</td>
            <td class="text-center">${renderCountdownBadge(t)}</td>
          </tr>`).join('');
    }

    // Tab 3: Top Clients Table
    const cliBody = document.getElementById('repClientsTableBody');
    if (cliBody) {
      const clients = data.clientsList || [];
      cliBody.innerHTML = clients.length === 0
        ? `<tr><td colspan="6" class="py-6 text-center text-slate-400">No client balances in this period.</td></tr>`
        : clients.slice(0, 25).map(c => `
          <tr class="hover:bg-slate-50">
            <td class="font-bold text-slate-900">${escapeHtml(c.clientName)}</td>
            <td class="text-center font-bold">${c.jobCount}</td>
            <td class="text-right tabular-nums">${fmt(c.totalDeposits)}</td>
            <td class="text-right tabular-nums text-rose-700">${fmt(c.totalExpenses)}</td>
            <td class="text-right tabular-nums text-amber-700">${fmt(c.heldCpo)}</td>
            <td class="text-right font-bold tabular-nums ${c.netBalance < 0 ? 'text-rose-700' : 'text-emerald-700'}">${fmt(c.netBalance)}</td>
          </tr>`).join('');
    }

    refreshIcons();
  } catch (err) {
    console.error('Error loading reports:', err);
    showToast('Failed to load report data.', 'error');
  }
}

function printExecutiveReportPdf() {
  const d = cachedReportData;
  if (!d) {
    alert('Please wait for the report data to finish loading.');
    return;
  }
  const k = d.kpis || {};
  const p = d.pnl || {};
  const fmt = (v) => `${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
  const win = window.open('', '_blank', 'width=950,height=900');
  if (!win) return alert('Please allow pop-ups to print the Executive Report PDF.');

  win.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Nohada Trading PLC — Executive Report (${escapeHtml(d.periodLabel || '')})</title>
        <style>
          body { font-family: Arial, sans-serif; color: #0f172a; padding: 28px; max-width: 900px; margin: 0 auto; font-size: 12px; }
          .hdr { border-bottom: 3px solid #0284c7; padding-bottom: 12px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-end; }
          .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 18px; }
          .kpi { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px; background: #f8fafc; }
          .kpi span { display: block; font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 700; }
          .kpi strong { display: block; font-size: 15px; margin-top: 3px; }
          h3 { font-size: 12px; text-transform: uppercase; color: #0284c7; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin: 18px 0 8px; }
          table { width: 100%; border-collapse: collapse; font-size: 11px; }
          th, td { border: 1px solid #cbd5e1; padding: 5px 8px; text-align: left; }
          th { background: #f1f5f9; font-weight: 700; }
          .r { text-align: right; font-variant-numeric: tabular-nums; }
          .sig { display: flex; justify-content: space-between; margin-top: 36px; font-size: 11px; }
          .sig div { width: 42%; border-top: 1px solid #334155; padding-top: 6px; text-align: center; }
        </style>
      </head>
      <body>
        <div class="hdr">
          <div>
            <h1 style="margin:0;font-size:20px;color:#0284c7;">NOHADA TRADING PLC</h1>
            <div style="color:#475569;margin-top:2px;">Executive Financial &amp; Operations Report</div>
          </div>
          <div style="text-align:right;">
            <div><strong>${escapeHtml(d.periodLabel || '')}</strong></div>
            <div style="color:#64748b;font-size:10px;">Generated: ${new Date(d.generatedAt || Date.now()).toLocaleString()}</div>
          </div>
        </div>

        <div class="kpis">
          <div class="kpi"><span>Job Files</span><strong>${k.totalJobs || 0} (${k.clearedJobsCount || 0} Cleared)</strong></div>
          <div class="kpi"><span>Deposits Received</span><strong>${fmt(k.totalDeposits)}</strong></div>
          <div class="kpi"><span>Disbursed Expenses</span><strong>${fmt(k.totalJobExpenses)}</strong></div>
          <div class="kpi"><span>Agency Revenue</span><strong>${fmt(k.totalServiceRevenue)}</strong></div>
          <div class="kpi"><span>Inland Freight (Paid / Unpaid)</span><strong>${fmt(k.totalFreight)}</strong></div>
          <div class="kpi"><span>Est. Net Profit</span><strong>${fmt(k.estimatedNetProfit)}</strong></div>
        </div>

        <h3>Profit &amp; Loss / Treasury Summary</h3>
        <table>
          <tr><th>Line Item</th><th class="r">Amount (ETB)</th></tr>
          <tr><td>Agency Service Charge Revenue</td><td class="r">${fmt(p.serviceRevenue)}</td></tr>
          <tr><td>Office Documentation Fees</td><td class="r">${fmt(p.officeRevenue)}</td></tr>
          <tr><td>Petty Cash GEBI (Cash In)</td><td class="r">${fmt(p.pettyGebi)}</td></tr>
          <tr><td>Petty Cash WOCHI (Expenses)</td><td class="r">-${fmt(p.pettyWochi)}</td></tr>
          <tr><td>Unsynced HR Payroll</td><td class="r">-${fmt(p.unsyncedPayroll)}</td></tr>
          <tr><td><strong>Estimated Net Operating Profit</strong></td><td class="r"><strong>${fmt(p.estimatedNetProfit)}</strong></td></tr>
          <tr><td>Held CPO Guarantees (Period)</td><td class="r">${fmt(k.heldCpoTotal)}</td></tr>
          <tr><td>Client Outstanding Balance</td><td class="r">${fmt(k.totalClientOutstanding)}</td></tr>
        </table>

        <h3>Expenses by Category</h3>
        <table>
          <tr><th>Category</th><th class="r">Entries</th><th class="r">Amount (ETB)</th></tr>
          ${(d.expensesByCategory || []).map(c => `<tr><td>${escapeHtml(c.category)}</td><td class="r">${c.count}</td><td class="r">${fmt(c.amount)}</td></tr>`).join('') || '<tr><td colspan="3">No expenses recorded in this period.</td></tr>'}
        </table>

        <h3>Inland Transport &amp; 30-Day Credit Summary</h3>
        <table>
          <tr><th>Metric</th><th class="r">Value</th></tr>
          <tr><td>Paid Transports / Freight</td><td class="r">${k.paidTrucksCount || 0} transports · ${fmt(k.paidFreight)}</td></tr>
          <tr><td>Unpaid Credit Transports / Freight</td><td class="r">${k.unpaidTrucksCount || 0} transports · ${fmt(k.unpaidFreight)}</td></tr>
          <tr><td>30-Day Alerts (Due Soon / Overdue)</td><td class="r">${k.dueSoonCount || 0} Due Soon · ${k.overdueCount || 0} Overdue</td></tr>
        </table>

        <h3>Top Clients (Period)</h3>
        <table>
          <tr><th>Client / Consignee</th><th class="r">Files</th><th class="r">Deposits</th><th class="r">Expenses</th><th class="r">Net Balance</th></tr>
          ${(d.clientsList || []).slice(0, 12).map(c => `<tr><td>${escapeHtml(c.clientName)}</td><td class="r">${c.jobCount}</td><td class="r">${fmt(c.totalDeposits)}</td><td class="r">${fmt(c.totalExpenses)}</td><td class="r">${fmt(c.netBalance)}</td></tr>`).join('') || '<tr><td colspan="5">No client activity in this period.</td></tr>'}
        </table>

        <div class="sig">
          <div>Prepared By (${escapeHtml(currentStaffUser?.displayName || 'Finance / Admin')})</div>
          <div>Approved By / Authorized Stamp</div>
        </div>
        <script>setTimeout(() => { window.print(); }, 300);</script>
      </body>
    </html>
  `);
  win.document.close();
}

function downloadCsv(filename, headers, rows) {
  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.map(escape).join(',')];
  rows.forEach(r => lines.push(r.map(escape).join(',')));
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
}

async function exportPeriodReportCsv(kind) {
  if (!cachedReportData) await loadReportsView();
  const d = cachedReportData;
  if (!d) return showToast('Could not load report data to export.', 'error');
  const k = d.kpis || {};
  const tag = (d.startDate && d.endDate) ? `${d.startDate}_to_${d.endDate}` : 'all_time';

  try {
    if (kind === 'summary') {
      downloadCsv(`nohada_executive_summary_${tag}.csv`,
        ['METRIC', 'VALUE'],
        [
          ['Period', d.periodLabel || 'All Time'],
          ['Total Job Files', k.totalJobs || 0],
          ['Opened in Period', k.openedJobsCount || 0],
          ['Cleared Jobs', k.clearedJobsCount || 0],
          ['In Transit Jobs', k.inTransitJobsCount || 0],
          ['Total Containers', k.totalContainers || 0],
          ['Total Deposits (ETB)', k.totalDeposits || 0],
          ['Operational Cash Deposits (ETB)', k.operatingCash || 0],
          ['CPO Guarantee Deposits (ETB)', k.cpoDeposits || 0],
          ['Held CPO Guarantees (ETB)', k.heldCpoTotal || 0],
          ['Total Disbursed Expenses (ETB)', k.totalJobExpenses || 0],
          ['Agency Service Revenue (ETB)', k.totalServiceRevenue || 0],
          ['Djibouti Costs Total (USD)', k.totalDjUsd || 0],
          ['Djibouti Costs Total (ETB)', k.totalDjEtb || 0],
          ['Inland Freight Total (ETB)', k.totalFreight || 0],
          ['Inland Freight Paid (ETB)', k.paidFreight || 0],
          ['Inland Freight Unpaid 30d (ETB)', k.unpaidFreight || 0],
          ['Petty Cash GEBI (ETB)', k.pettyGebi || 0],
          ['Petty Cash WOCHI (ETB)', k.pettyWochi || 0],
          ['HR Payroll Paid (ETB)', k.totalHrPayrollPaid || 0],
          ['Client Outstanding (ETB)', k.totalClientOutstanding || 0],
          ['Estimated Net Profit (ETB)', k.estimatedNetProfit || 0]
        ]
      );
    } else if (kind === 'jobs') {
      downloadCsv(`nohada_jobs_${tag}.csv`,
        ['FILE REF', 'CONSIGNEE', 'DRY PORT', 'DJ AGENT', 'STATUS', 'OPENING DATE', 'RETURN DATE', 'CONTAINERS', 'DEPOSITS (ETB)', 'EXPENSES (ETB)', 'SERVICE CHARGE (ETB)', 'NET BALANCE (ETB)'],
        (d.jobsList || []).map(j => [j.fileRefNumber, j.consigneeName, j.operationPort, j.djAgent, j.status, j.openingDate, j.returnDate, j.containersCount, j.totalDeposits, j.totalExpenses, j.serviceCharge, j.netBalance])
      );
    } else if (kind === 'deposits') {
      downloadCsv(`nohada_deposits_cpo_${tag}.csv`,
        ['DATE', 'FILE REF', 'CONSIGNEE', 'BANK', 'DEPOSITED BY', 'TYPE', 'CATEGORY', 'AMOUNT (ETB)', 'STATUS', 'PURPOSE', 'RETURNED TO', 'RETURN DATE'],
        (d.depositsList || []).map(x => [x.date, x.fileRefNumber, x.consigneeName, x.bank, x.depositedBy, x.type, x.category, x.amount, x.status, x.purpose, x.returnedTo, x.returnDate])
      );
    } else if (kind === 'expenses') {
      downloadCsv(`nohada_expenses_${tag}.csv`,
        ['DATE', 'FILE REF', 'CONSIGNEE', 'CATEGORY', 'DESCRIPTION', 'CONTAINER REF', 'PAID TO', 'RECEIPT NO', 'CURRENCY', 'ORIGINAL AMOUNT', 'FX RATE', 'AMOUNT (ETB)'],
        (d.expensesList || []).map(e => [e.date, e.fileRefNumber, e.consigneeName, e.category, e.description, e.containerRef, e.paidTo, e.receiptNo, e.currency, e.originalAmount, e.exchangeRate, e.amount])
      );
    } else if (kind === 'dj') {
      downloadCsv(`nohada_djibouti_costs_${tag}.csv`,
        ['FILE REF', 'CONSIGNEE', 'DJ AGENT', 'DRY PORT', 'CONTAINERS', 'RETURN DATE', 'TOTAL DJ (USD)', 'TOTAL DJ (ETB)'],
        (d.jobsList || []).map(j => [j.fileRefNumber, j.consigneeName, j.djAgent, j.operationPort, j.containersCount, j.returnDate, j.djTotalUsd, j.djTotalEtb])
      );
    } else if (kind === 'transport') {
      downloadCsv(`nohada_inland_transport_${tag}.csv`,
        ['FILE REF', 'PLATE NO', 'WAYBILL NO', 'OWNER', 'PLACE OF DELIVERY', 'DOC RECEIVING DATE', 'DUE DATE (30D)', 'DAYS REMAINING', 'ALERT LEVEL', 'PAYMENT STATUS', 'QUINTALS', 'RATE/QNT', 'RETENTION (ETB)', 'TOTAL FREIGHT (ETB)', 'TRIP STATUS'],
        (d.transportList || []).map(t => [t.fileRef, t.truckPlate, t.waybillNo, t.ownerName, t.placeOfDelivery, t.docReceivingDate, t.paymentDueDate, t.daysRemaining, t.alertLevel, t.paymentStatus, t.quintals, t.ratePerQuintal, t.retentionEtb, t.totalFreightEtb, t.status])
      );
    } else if (kind === 'petty') {
      downloadCsv(`nohada_petty_cash_${tag}.csv`,
        ['DATE', 'ACCOUNT SOURCE', 'ENTRY TYPE', 'CATEGORY', 'DESCRIPTION', 'LINKED JOB REF', 'FROM / PAID TO', 'AMOUNT (ETB)'],
        (d.pettyCashList || []).map(p => [p.date, p.accountSource, p.entryType, p.category, p.description, p.linkedJobRef, p.fromPerson, p.amount])
      );
    } else if (kind === 'clients') {
      downloadCsv(`nohada_client_balances_${tag}.csv`,
        ['CLIENT NAME', 'TIN', 'PHONE', 'JOB FILES', 'DEPOSITS (ETB)', 'EXPENSES & FEES (ETB)', 'HELD CPO (ETB)', 'NET BALANCE (ETB)'],
        (d.clientsList || []).map(c => [c.clientName, c.tin, c.phone, c.jobCount, c.totalDeposits, c.totalExpenses, c.heldCpo, c.netBalance])
      );
    }
    showToast(`✅ Exported ${kind.toUpperCase()} report (${d.periodLabel || tag})`, 'success');
  } catch (err) {
    console.error(err);
    showToast('Failed to export CSV: ' + err.message, 'error');
  }
}

async function exportDatasetCsv(kind) {
  return exportPeriodReportCsv(kind);
}

function handleImportFileSelect(event) {
  const file = event.target.files?.[0];
  parsedImportRows = [];
  const btn = document.getElementById('confirmImportBtn');
  const box = document.getElementById('importPreviewBox');
  if (btn) btn.disabled = true;
  if (!file) {
    if (box) box.classList.add('hidden');
    return;
  }

  if (typeof XLSX === 'undefined') {
    alert('Excel parser (SheetJS) is still loading or blocked offline. Please try a .csv or reload.');
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
      const firstSheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });
      parsedImportRows = rows;

      if (!rows.length) {
        alert('No data rows found in the uploaded file.');
        return;
      }

      const headers = Object.keys(rows[0]).slice(0, 8);
      const previewRows = rows.slice(0, 5);
      document.getElementById('importPreviewMeta').textContent = `Ready to import ${rows.length} rows from "${file.name}" (Sheet: ${wb.SheetNames[0]})`;
      document.getElementById('importPreviewTableWrap').innerHTML = `
        <table class="w-full text-left border-collapse border border-slate-200 bg-white">
          <thead>
            <tr class="bg-slate-100 border-b border-slate-200">
              ${headers.map(h => `<th class="py-1.5 px-2 font-bold text-slate-700">${h}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${previewRows.map(r => `<tr class="border-b border-slate-100">${headers.map(h => `<td class="py-1 px-2">${r[h]}</td>`).join('')}</tr>`).join('')}
          </tbody>
        </table>
      `;
      if (box) box.classList.remove('hidden');
      if (btn) btn.disabled = false;
    } catch (err) {
      console.error(err);
      alert('Could not parse Excel/CSV file.');
    }
  };
  reader.readAsArrayBuffer(file);
}

async function confirmBulkImport() {
  if (!parsedImportRows.length) return;
  const targetType = document.getElementById('importTargetType').value;
  try {
    const res = await fetch('/api/admin/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetType, rows: parsedImportRows })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Import failed');

    alert(`✅ Import complete! Imported: ${data.importedCount}, Skipped (duplicates/empty): ${data.skippedCount}`);
    parsedImportRows = [];
    document.getElementById('importExcelFileInput').value = '';
    document.getElementById('importPreviewBox').classList.add('hidden');
    document.getElementById('confirmImportBtn').disabled = true;
    loadReportsView();
  } catch (err) {
    console.error(err);
    alert(err.message || 'Import error');
  }
}

// -----------------------------------------------------------------------------
// MODULE 4: CLIENT INVOICING, SERVICE CHARGE (S. CHARGE) & PRINT STATEMENT
// -----------------------------------------------------------------------------
let cachedInvoicesList = [];

function autoCalcFreightTariff() {
  const mode = document.getElementById('trTariffModeSelect')?.value || 'MANUAL';
  const quintalBox = document.getElementById('trQuintalTariffBox');
  const containerFlatBox = document.getElementById('trContainerFlatBox');
  const totalFreightInp = document.getElementById('trTotalFreightInput');

  if (quintalBox) quintalBox.classList.toggle('hidden', mode !== 'QUINTAL');
  if (containerFlatBox) containerFlatBox.classList.toggle('hidden', mode !== 'CONTAINER_FLAT');

  if (mode === 'QUINTAL') {
    const qty = Number(document.getElementById('trQuintalQtyInput')?.value || 0);
    const rate = Number(document.getElementById('trQuintalRateInput')?.value || 0);
    if (qty > 0 && rate > 0 && totalFreightInp) {
      totalFreightInp.value = Math.round(qty * rate);
    }
  } else if (mode === 'CONTAINER_FLAT') {
    const flatType = document.getElementById('trContainerFlatType')?.value || '20000';
    if (flatType === 'CUSTOM') {
      const customVal = Number(document.getElementById('trContainerFlatCustomInput')?.value || 0);
      if (customVal > 0 && totalFreightInp) totalFreightInp.value = customVal;
    } else {
      const flatVal = Number(flatType || 20000);
      if (totalFreightInp) totalFreightInp.value = flatVal;
    }
  }
}

async function loadInvoicesView() {
  const status = document.getElementById('invStatusFilter')?.value || 'ALL';
  const search = document.getElementById('invSearchInput')?.value || '';
  const tbody = document.getElementById('invoicesTableBody');
  if (!tbody) return;

  try {
    const params = new URLSearchParams();
    if (status && status !== 'ALL') params.append('status', status);
    if (search.trim()) params.append('search', search.trim());

    const res = await fetch(`/api/finance/invoices?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to load invoices');
    const data = await res.json();

    cachedInvoicesList = data.invoices || [];
    const s = data.summary || {};

    const fmt = (v) => `${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
    if (document.getElementById('invTotalServiceRev')) document.getElementById('invTotalServiceRev').textContent = fmt(s.totalServiceRevenue);
    if (document.getElementById('invTotalBilled')) document.getElementById('invTotalBilled').textContent = fmt(s.totalBilledEtb);
    if (document.getElementById('invTotalCollected')) document.getElementById('invTotalCollected').textContent = fmt(s.totalCollectedEtb);
    if (document.getElementById('invTotalOutstanding')) document.getElementById('invTotalOutstanding').textContent = fmt(s.totalOutstandingEtb);

    renderInvoicesTable(cachedInvoicesList);
  } catch (err) {
    console.error(err);
    tbody.innerHTML = `<tr><td colspan="9" class="py-8 text-center text-rose-500 font-medium">Error loading client invoices.</td></tr>`;
  }
}

function renderInvoicesTable(list) {
  const tbody = document.getElementById('invoicesTableBody');
  if (!tbody) return;

  if (!list || list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" class="py-10 text-center text-slate-400">No invoices match your filter.</td></tr>`;
    refreshIcons();
    return;
  }

  tbody.innerHTML = list.map(inv => {
    const fees = Number(inv.serviceChargeEtb || 0) + Number(inv.officeChargeEtb || 0);
    const st = (inv.paymentStatus || 'UNPAID').toUpperCase();
    const badge = st === 'PAID'
      ? `<span class="badge-pill badge-paid">PAID</span>`
      : st === 'PARTIAL'
        ? `<span class="badge-pill badge-credit">PARTIAL</span>`
        : `<span class="badge-pill badge-due">UNPAID</span>`;

    const bal = Number(inv.netBalance || 0);
    const balClass = bal < 0 ? 'text-rose-600' : bal > 0 ? 'text-emerald-700' : 'text-slate-600';

    return `
      <tr class="hover:bg-slate-50/70 transition">
        <td class="py-3 px-4 align-top">
          <div class="font-bold text-slate-900">${inv.invoiceNo}</div>
          <div class="text-[11px] text-slate-500">${inv.invoiceDate || '—'}</div>
        </td>
        <td class="py-3 px-4 align-top">
          <div class="font-bold text-sky-700 cursor-pointer hover:underline" onclick="loadJobCockpit('${inv.jobId}')">${inv.fileRefNumber}</div>
          <div class="text-[11px] text-slate-700 font-semibold">${inv.consigneeName}</div>
        </td>
        <td class="py-3 px-4 align-top text-right tabular-nums">${formatTransportEtb(inv.totalExpenses)}</td>
        <td class="py-3 px-4 align-top text-right tabular-nums font-semibold text-emerald-700">${formatTransportEtb(fees)}</td>
        <td class="py-3 px-4 align-top text-right tabular-nums font-bold text-slate-900">${formatTransportEtb(inv.totalBilled)}</td>
        <td class="py-3 px-4 align-top text-right tabular-nums text-sky-700">${formatTransportEtb(inv.totalOperatingCash)}</td>
        <td class="py-3 px-4 align-top text-right tabular-nums font-extrabold ${balClass}">${formatTransportEtb(bal)}</td>
        <td class="py-3 px-4 align-top text-center">${badge}</td>
        <td class="py-3 px-4 align-top text-right">
          <div class="inline-flex items-center gap-1">
            <button onclick="openJobBillingModal('${inv.jobId}')" class="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[10px] font-bold cursor-pointer">
              Set S. Charge
            </button>
            <button onclick="openPrintInvoiceModal('${inv.jobId}')" class="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer">
              <i data-lucide="printer" class="w-3 h-3"></i> Print
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  refreshIcons();
}

async function openJobBillingModal(jobId) {
  if (!jobId) return;
  try {
    const res = await fetch(`/api/jobs/${jobId}`);
    if (!res.ok) throw new Error('Failed to load job');
    const job = await res.json();
    const b = job.billing || {};

    document.getElementById('billJobIdInput').value = job.id;
    document.getElementById('billingModalTitle').textContent = `Billing & S. Charge — ${job.fileRefNumber}`;
    document.getElementById('billInvoiceNoInput').value = b.invoiceNo || `INV-${(job.fileRefNumber || job.id).replace('/', '-')}`;
    document.getElementById('billInvoiceDateInput').value = b.invoiceDate || new Date().toISOString().split('T')[0];
    document.getElementById('billServiceChargeInput').value = b.serviceChargeEtb || '';
    document.getElementById('billOfficeChargeInput').value = b.officeChargeEtb || '';
    document.getElementById('billPaymentStatusInput').value = (b.paymentStatus || 'UNPAID').toUpperCase();
    document.getElementById('billNotesInput').value = b.notes || '';

    document.getElementById('modalJobBilling').classList.remove('hidden');
    refreshIcons();
  } catch (err) {
    console.error(err);
    alert('Could not load job billing details');
  }
}

async function submitJobBilling() {
  const jobId = document.getElementById('billJobIdInput').value;
  if (!jobId) return;

  const payload = {
    invoiceNo: document.getElementById('billInvoiceNoInput').value.trim(),
    invoiceDate: document.getElementById('billInvoiceDateInput').value,
    serviceChargeEtb: Number(document.getElementById('billServiceChargeInput').value || 0),
    officeChargeEtb: Number(document.getElementById('billOfficeChargeInput').value || 0),
    paymentStatus: document.getElementById('billPaymentStatusInput').value,
    notes: document.getElementById('billNotesInput').value.trim()
  };

  try {
    const res = await fetch(`/api/jobs/${jobId}/billing`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to save billing');

    closeModal('modalJobBilling');
    await refreshActiveFinanceViews(jobId);
    alert('✅ Service Charge & Invoice updated!');
  } catch (err) {
    console.error(err);
    alert('Error saving billing details');
  }
}

function numberToEnglishWords(n) {
  const val = Number(n) || 0;
  if (val === 0) return 'Zero Birr Only';
  const units = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function convertGroup(num) {
    let str = '';
    if (num >= 100) {
      str += units[Math.floor(num / 100)] + ' Hundred ';
      num %= 100;
    }
    if (num >= 20) {
      str += tens[Math.floor(num / 10)] + ' ';
      num %= 10;
    }
    if (num > 0) {
      str += units[num] + ' ';
    }
    return str;
  }

  let amount = Math.floor(val);
  let cents = Math.round((val - amount) * 100);
  let words = '';

  if (amount >= 1000000) {
    words += convertGroup(Math.floor(amount / 1000000)) + 'Million ';
    amount %= 1000000;
  }
  if (amount >= 1000) {
    words += convertGroup(Math.floor(amount / 1000)) + 'Thousand ';
    amount %= 1000;
  }
  if (amount > 0) {
    words += convertGroup(amount);
  }

  let result = words.trim() + ' Birr';
  if (cents > 0) {
    result += ' and ' + cents + '/100 Cents';
  } else {
    result += ' Only';
  }
  return result;
}

async function openPrintInvoiceModal(jobId) {
  if (!jobId) return;
  try {
    const res = await fetch(`/api/jobs/${jobId}`);
    if (!res.ok) throw new Error('Failed to load job');
    const job = await res.json();
    const b = job.billing || {};
    const fs = job.financialSummary || {};

    const invNo = b.invoiceNo || `39${Math.floor(100 + Math.random() * 900)}`;
    const invDate = b.invoiceDate || new Date().toISOString().split('T')[0];
    const expenses = Array.isArray(job.expenses) ? job.expenses : [];
    const deposits = job.deposits || [];

    const serviceCharge = Number(b.serviceChargeEtb || 0);
    const officeCharge = Number(b.officeChargeEtb || 0);

    const expSubtotal = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const feesSubtotal = serviceCharge + officeCharge;
    const subtotal = expSubtotal + feesSubtotal;
    const vatAmount = Math.round(subtotal * 0.15);
    const grandTotal = subtotal + vatAmount;

    const totalDepositsPaid = deposits.reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const netAmountDue = Math.max(0, grandTotal - totalDepositsPaid);

    const itemRows = [];
    let sn = 1;

    expenses.forEach(e => {
      itemRows.push(`
        <tr>
          <td class="text-center font-bold text-slate-500">${sn++}</td>
          <td><span class="font-bold text-slate-900">${escapeHtml(e.category || 'Disbursed Expense')}</span> — ${escapeHtml(e.description || '')}</td>
          <td class="text-center font-semibold">Pcs</td>
          <td class="text-center font-bold">1</td>
          <td class="text-right font-mono font-semibold">${Number(e.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
          <td class="text-right font-mono font-bold">${Number(e.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
        </tr>
      `);
    });

    if (serviceCharge > 0) {
      itemRows.push(`
        <tr>
          <td class="text-center font-bold text-slate-500">${sn++}</td>
          <td><span class="font-bold text-slate-900">Nohada Agency Service Charge (S. Charge)</span></td>
          <td class="text-center font-semibold">Job</td>
          <td class="text-center font-bold">1</td>
          <td class="text-right font-mono font-semibold">${serviceCharge.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
          <td class="text-right font-mono font-bold">${serviceCharge.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
        </tr>
      `);
    }

    if (officeCharge > 0) {
      itemRows.push(`
        <tr>
          <td class="text-center font-bold text-slate-500">${sn++}</td>
          <td><span class="font-bold text-slate-900">Office Documentation &amp; Processing Charge</span></td>
          <td class="text-center font-semibold">Job</td>
          <td class="text-center font-bold">1</td>
          <td class="text-right font-mono font-semibold">${officeCharge.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
          <td class="text-right font-mono font-bold">${officeCharge.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
        </tr>
      `);
    }

    const wordsText = numberToEnglishWords(grandTotal);

    document.getElementById('printableInvoiceBody').innerHTML = `
      <div id="invoicePrintArea" class="p-6 bg-white text-slate-900 font-sans space-y-4">
        <!-- Official Ethiopian Receipt Header (Matches Image 1:1) -->
        <div class="flex items-start justify-between border-b-2 border-slate-900 pb-3">
          <div class="flex items-center gap-3">
            <div class="w-14 h-14 rounded-xl bg-slate-900 text-white font-black text-xl flex items-center justify-center shrink-0">
              N
            </div>
            <div>
              <h1 class="text-lg font-black tracking-tight text-slate-900">ኖሃዳ ትሬዲንግ ኃ.የተ.ግ.ማ · Nohada Trading P.L.C.</h1>
              <p class="text-xs text-slate-600 font-medium">Customs Clearing, Freight Forwarding &amp; Port Transit</p>
              <div class="text-[11px] text-slate-700 font-bold mt-0.5">TIN Number: 009842811 · Mercato Ras Sosa Bldg #304, Addis Ababa</div>
            </div>
          </div>
          <div class="text-right text-xs">
            <div>Date: <strong class="font-bold text-slate-900">${invDate}</strong></div>
            <div class="mt-1">No: <strong class="font-bold text-slate-900">INV-${invNo}</strong></div>
          </div>
        </div>

        <h2 class="text-center text-lg font-black tracking-widest uppercase text-slate-900 underline my-2">Proforma Invoice / Official Cash Receipt</h2>

        <!-- Client & File Info (Matches Image 1:1) -->
        <div class="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
          <div>
            <div>To: <strong class="font-bold text-slate-900 text-sm">${escapeHtml(job.consignee?.name || job.customerName || '—')}</strong></div>
            <div>Phone: <span class="font-semibold text-slate-800">${escapeHtml(job.consignee?.phone || '—')}</span></div>
            <div>TIN: <span class="font-mono font-bold text-slate-800">${escapeHtml(job.consignee?.tin || '—')}</span></div>
          </div>
          <div class="text-right">
            <div>Company File Ref: <strong class="font-mono font-bold text-sky-800">${escapeHtml(job.fileRefNumber)}</strong></div>
            <div>Customs Dec #: <span class="font-mono font-bold text-slate-800">${escapeHtml(job.declaration?.decNumber || job.decNumber || '—')}</span></div>
            <div>Container / BL: <span class="font-mono font-bold text-slate-800">${escapeHtml(job.containerNumber || job.blNumber || '—')}</span></div>
          </div>
        </div>

        <!-- Itemized Table (Matches Image 1:1) -->
        <table class="w-full border border-slate-300 text-xs border-collapse">
          <thead>
            <tr class="bg-slate-100 border-b border-slate-300 text-[11px] font-bold text-slate-800 uppercase">
              <th class="py-2 px-2.5 w-10 text-center">S/N</th>
              <th class="py-2 px-3 text-left">Description</th>
              <th class="py-2 px-2.5 w-14 text-center">Unit</th>
              <th class="py-2 px-2.5 w-12 text-center">Qty</th>
              <th class="py-2 px-3 text-right w-28">Unit Price</th>
              <th class="py-2 px-3 text-right w-32">Total Amount</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200">
            ${itemRows.join('')}
            <!-- Subtotal & VAT Rows (Matches Image 1:1) -->
            <tr class="font-bold bg-slate-50">
              <td colspan="4" class="py-1.5 px-3 text-right">ድምር / Sub Total</td>
              <td colspan="2" class="py-1.5 px-3 text-right font-mono text-slate-900">${subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })} ETB</td>
            </tr>
            <tr class="font-bold bg-slate-50">
              <td colspan="4" class="py-1.5 px-3 text-right">ተ.እ.ታ / VAT (15%)</td>
              <td colspan="2" class="py-1.5 px-3 text-right font-mono text-slate-900">${vatAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} ETB</td>
            </tr>
            <tr class="font-black bg-amber-50 text-slate-900 border-t-2 border-slate-400">
              <td colspan="4" class="py-2 px-3 text-right">ጠቅላላ ዋጋ / Grand Total</td>
              <td colspan="2" class="py-2 px-3 text-right font-mono text-base">${grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })} ETB</td>
            </tr>
            ${totalDepositsPaid > 0 ? `
              <tr class="font-semibold text-emerald-800 bg-emerald-50">
                <td colspan="4" class="py-1.5 px-3 text-right">የቅድሚያ ክፍያ / Advances &amp; Deposits Paid</td>
                <td colspan="2" class="py-1.5 px-3 text-right font-mono">-${totalDepositsPaid.toLocaleString('en-US', { minimumFractionDigits: 2 })} ETB</td>
              </tr>
              <tr class="font-black text-rose-900 bg-rose-50 border-t border-rose-200">
                <td colspan="4" class="py-2 px-3 text-right">የተጣራ ክፍያ / Net Amount Due</td>
                <td colspan="2" class="py-2 px-3 text-right font-mono text-base">${netAmountDue.toLocaleString('en-US', { minimumFractionDigits: 2 })} ETB</td>
              </tr>
            ` : ''}
          </tbody>
        </table>

        <!-- Amount in Words (Matches Image 1:1) -->
        <div class="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs">
          <span class="font-bold text-slate-700">Amount in words:</span>
          <strong class="text-slate-900 ml-1.5 font-bold">${wordsText}</strong>
        </div>

        <!-- Signature Block (Matches Image 1:1) -->
        <div class="flex items-center justify-between pt-6 text-xs text-slate-800">
          <div>
            Prepared By: <strong class="font-bold text-slate-900">${escapeHtml(currentStaffUser?.displayName || '—')}</strong>
          </div>
          <div>
            Signature: <span class="border-b border-slate-900 inline-block w-48 ml-2"></span>
          </div>
        </div>

        <!-- NB Box (Matches Image 1:1) -->
        <div class="text-[10px] text-slate-500 border-t border-slate-200 pt-2 space-y-0.5 font-medium">
          <div><strong>NB:</strong> 1. The validity of this proforma invoice is for 15 days.</div>
          <div>2. The price of charges is prepared as per Ethiopian Customs &amp; Revenue Ministry (MOR) authorized TIN &amp; invoice guidelines.</div>
        </div>
      </div>
    `;

    document.getElementById('modalPrintInvoice').classList.remove('hidden');
    refreshIcons();
  } catch (err) {
    console.error(err);
    showToast('Could not generate official invoice: ' + err.message, 'error');
  }
}

function printInvoiceStatement() {
  const area = document.getElementById('invoicePrintArea');
  if (!area) return;
  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) {
    window.print();
    return;
  }
  win.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Nohada Trading PLC — Client Settlement Statement</title>
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body class="p-8 bg-white text-slate-900">
        ${area.innerHTML}
        <script>setTimeout(() => { window.print(); }, 400);</script>
      </body>
    </html>
  `);
  win.document.close();
}

// -----------------------------------------------------------------------------
// MODULE 3: INLAND TRANSPORT, FLEET, RECEIVING FORM & 30-DAY CREDIT COUNTDOWN
// -----------------------------------------------------------------------------
let cachedTransportDispatches = [];
let cachedTransportJobs = [];
let editingTransportId = null;

function formatTransportEtb(val) {
  return Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

async function ensureTransportJobsLoaded(forceRefresh = false) {
  if (!forceRefresh && cachedTransportJobs.length > 0) return cachedTransportJobs;
  try {
    if (!forceRefresh && Array.isArray(currentJobs) && currentJobs.length > 0) {
      cachedTransportJobs = currentJobs;
      return cachedTransportJobs;
    }
    const res = await fetch('/api/jobs');
    if (res.ok) cachedTransportJobs = await res.json();
  } catch (err) {
    console.error('Error loading jobs for transport picker:', err);
  }
  return cachedTransportJobs;
}

async function openTrRefDropdown(forceAll = true) {
  const dd = document.getElementById('trRefDropdown');
  if (!dd) return;
  await ensureTransportJobsLoaded(false);
  filterTrRefDropdown(forceAll);
  dd.classList.remove('hidden');
}

function filterTrRefDropdown(forceAll = false) {
  const dd = document.getElementById('trRefDropdown');
  const inp = document.getElementById('trFileRefInput');
  if (!dd) return;
  const q = forceAll ? '' : (inp?.value || '').trim().toLowerCase();
  const list = (cachedTransportJobs || []).filter(j => {
    if (!q) return true;
    return (j.fileRefNumber || '').toLowerCase().includes(q)
      || (j.consignee?.name || j.customerName || '').toLowerCase().includes(q)
      || (j.blNumber || '').toLowerCase().includes(q)
      || (j.containerNumber || '').toLowerCase().includes(q);
  });
  dd.innerHTML = list.length === 0
    ? `<div class="px-3 py-2.5 text-xs text-slate-400 italic">No matching File Ref No. (you can still type manually)</div>`
    : list.slice(0, 40).map(j => `
      <button type="button" onclick="selectTrJobRef('${escapeHtml(j.fileRefNumber || '')}', '${escapeHtml(j.containerNumber || '')}')" class="w-full text-left px-3 py-2 hover:bg-sky-50 flex items-center justify-between gap-2 cursor-pointer">
        <div class="min-w-0">
          <div class="font-bold text-xs text-[#0284c7] truncate">${escapeHtml(j.fileRefNumber || '')} <span class="text-slate-800">— ${escapeHtml(j.consignee?.name || j.customerName || 'N/A')}</span></div>
          <div class="text-[10px] text-slate-400 truncate">B/L: ${escapeHtml(j.blNumber || 'PENDING')} · Ctr: ${escapeHtml(j.containerNumber || '—')}</div>
        </div>
        <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9px] font-bold shrink-0">${escapeHtml(j.operationPort || 'MOJ')}</span>
      </button>
    `).join('');
  if (!forceAll) dd.classList.remove('hidden');
}

function selectTrJobRef(fileRef, containerNo) {
  const refInp = document.getElementById('trFileRefInput');
  const ctrInp = document.getElementById('trContainerInput');
  const dd = document.getElementById('trRefDropdown');
  if (refInp) refInp.value = fileRef || '';
  if (ctrInp && !ctrInp.value.trim() && containerNo && containerNo !== 'PENDING') {
    ctrInp.value = containerNo;
  }
  if (dd) dd.classList.add('hidden');
}

document.addEventListener('click', (e) => {
  const wrap = document.getElementById('trRefComboboxWrap');
  const dd = document.getElementById('trRefDropdown');
  if (wrap && dd && !wrap.contains(e.target)) dd.classList.add('hidden');
});

function autoCalcFreightTariff() {
  const qty = Number(document.getElementById('trQuintalQtyInput')?.value) || 0;
  const rate = Number(document.getElementById('trQuintalRateInput')?.value) || 0;
  const retention = Number(document.getElementById('trRetentionEtbInput')?.value) || 0;
  const total = Number(((qty * rate) + retention).toFixed(2));
  const totalEl = document.getElementById('trTotalFreightInput');
  if (totalEl && (qty > 0 || rate > 0 || retention > 0)) {
    totalEl.value = total;
  }
  const hint = document.getElementById('trTariffFormulaHint');
  if (hint) {
    if (qty > 0 || rate > 0 || retention > 0) {
      hint.innerHTML = `Calculation: <strong>${qty.toLocaleString()}</strong> Qnt × <strong>${rate.toLocaleString()}</strong> ETB + <strong>${retention.toLocaleString()}</strong> ETB Retention = <strong class="text-[#0284c7]">${formatTransportEtb(total)} ETB</strong>`;
    } else {
      hint.textContent = 'Formula: (Cargo Qty × Rate per Quintal) + Retention = Total Freight (ETB)';
    }
  }
}

function renderCountdownBadge(d) {
  const isPaid = (d.paymentStatus || '').toUpperCase() === 'PAID';
  if (isPaid) {
    return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">PAID</span>`;
  }
  const days = (d.daysRemaining !== undefined && d.daysRemaining !== null) ? Number(d.daysRemaining) : 30;
  const level = (d.alertLevel || (days <= 0 ? 'RED' : days <= 10 ? 'YELLOW' : 'GREEN')).toUpperCase();
  if (level === 'RED') {
    const label = days < 0 ? `Overdue ${Math.abs(days)}d` : 'Due Today (0d)';
    return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-300">🔴 ${label}</span>`;
  }
  if (level === 'YELLOW') {
    return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-300">🟡 ${days}d left (Due Soon)</span>`;
  }
  return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">🟢 ${days}d left</span>`;
}

function getDocsChecklistFromDispatch(d) {
  const c = d.docsChecklist || {};
  return {
    truckWayBill: Boolean(c.truckWayBill),
    freightOrder: Boolean(c.freightOrder),
    galafyPaper: Boolean(c.galafyPaper),
    interchange: Boolean(c.interchange),
    librayCopy: Boolean(c.librayCopy),
    receipt: Boolean(c.receipt)
  };
}

function countCheckedDocs(d) {
  if (typeof d.docsCount === 'number') return d.docsCount;
  const c = getDocsChecklistFromDispatch(d);
  return Object.values(c).filter(Boolean).length;
}

async function loadTransportOverview() {
  const tbody = document.getElementById('trOvAlertsTableBody');
  try {
    const res = await fetch('/api/transport');
    if (!res.ok) throw new Error('Failed to fetch transport overview');
    const data = await res.json();
    const list = data.dispatches || [];
    cachedTransportDispatches = list;
    const s = data.summary || {};

    if (document.getElementById('trOvTotalCount')) document.getElementById('trOvTotalCount').textContent = s.totalDispatches || 0;
    if (document.getElementById('trOvTransitSub')) document.getElementById('trOvTransitSub').textContent = `${s.inTransitCount || 0} In Transit · ${s.deliveredCount || 0} Delivered`;
    if (document.getElementById('trOvUnpaidEtb')) document.getElementById('trOvUnpaidEtb').innerHTML = `${formatTransportEtb(s.unpaidFreightEtb ?? s.balanceDueEtb ?? 0)} <span class="text-xs font-bold text-slate-500">ETB</span>`;
    if (document.getElementById('trOvUnpaidCount')) document.getElementById('trOvUnpaidCount').textContent = `${s.unpaidCount || 0} Unpaid Transports`;
    if (document.getElementById('trOvAlertCount')) document.getElementById('trOvAlertCount').textContent = (Number(s.dueSoonCount || 0) + Number(s.overdueCount || 0));
    if (document.getElementById('trOvAlertSub')) document.getElementById('trOvAlertSub').textContent = `${s.dueSoonCount || 0} Due Soon · ${s.overdueCount || 0} Overdue`;
    if (document.getElementById('trOvPaidEtb')) document.getElementById('trOvPaidEtb').innerHTML = `${formatTransportEtb(s.paidFreightEtb || 0)} <span class="text-xs font-bold text-slate-500">ETB</span>`;
    if (document.getElementById('trOvPaidCount')) document.getElementById('trOvPaidCount').textContent = `${s.paidCount || 0} Paid Transports`;

    if (!tbody) return;
    const unpaidSorted = list
      .filter(d => (d.paymentStatus || 'UNPAID').toUpperCase() !== 'PAID')
      .sort((a, b) => Number(a.daysRemaining ?? 999) - Number(b.daysRemaining ?? 999));

    if (unpaidSorted.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" class="py-8 text-center text-slate-400">No unpaid 30-day credit dispatches pending. All transports are paid!</td></tr>`;
      refreshIcons();
      return;
    }

    tbody.innerHTML = unpaidSorted.map(d => {
      const docsCnt = countCheckedDocs(d);
      const docsBadge = docsCnt === 6
        ? `<span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[10px]">6/6 Complete</span>`
        : `<span class="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold text-[10px]">${docsCnt}/6 Docs</span>`;
      return `
        <tr class="hover:bg-slate-50 transition">
          <td class="py-3 px-3">
            <div class="font-bold text-[#0284c7]">${escapeHtml(d.fileRef || 'Unlinked')}</div>
            <div class="text-[11px] font-mono text-slate-700">${escapeHtml(d.truckPlate || '—')}</div>
          </td>
          <td class="py-3 px-3">
            <div class="font-semibold text-slate-800">${escapeHtml(d.ownerName || d.driverName || '—')}</div>
            <div class="text-[10px] text-slate-500">${escapeHtml(d.placeOfDelivery || d.route || '—')}</div>
          </td>
          <td class="py-3 px-3 text-slate-700 font-medium">${escapeHtml(d.docReceivingDate || d.dispatchDate || '—')}</td>
          <td class="py-3 px-3 font-bold text-slate-900">${escapeHtml(d.paymentDueDate || '—')}</td>
          <td class="py-3 px-3 text-right font-extrabold text-slate-900 tabular-nums">${formatTransportEtb(d.totalFreightEtb || 0)}</td>
          <td class="py-3 px-3 text-center">${docsBadge}</td>
          <td class="py-3 px-3 text-center">${renderCountdownBadge(d)}</td>
          <td class="py-3 px-3 text-center">
            <div class="inline-flex items-center gap-1">
              <button type="button" onclick="markTransportPaid('${d.id}')" class="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer">Mark Paid</button>
              <button type="button" onclick="printTransportReceivingForm('${d.id}')" class="px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[10px] font-bold cursor-pointer">Print</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
    refreshIcons();
  } catch (err) {
    console.error(err);
    if (tbody) tbody.innerHTML = `<tr><td colspan="8" class="py-8 text-center text-rose-500 font-medium">Error loading transport overview.</td></tr>`;
  }
}

async function loadTransportDispatches() {
  const status = document.getElementById('trStatusFilter')?.value || 'ALL';
  const paymentFilter = document.getElementById('trPaymentFilter')?.value || 'ALL';
  const search = document.getElementById('trSearchInput')?.value || '';
  const tbody = document.getElementById('transportTableBody');
  if (!tbody) return;

  try {
    const params = new URLSearchParams();
    if (status && status !== 'ALL') params.append('status', status);
    if (paymentFilter && paymentFilter !== 'ALL') params.append('paymentFilter', paymentFilter);
    if (search.trim()) params.append('search', search.trim());

    const res = await fetch(`/api/transport?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch transport dispatches');
    const data = await res.json();

    cachedTransportDispatches = data.dispatches || [];
    const s = data.summary || {};

    if (document.getElementById('trTotalCount')) document.getElementById('trTotalCount').textContent = s.totalDispatches || 0;
    if (document.getElementById('trInTransitCount')) document.getElementById('trInTransitCount').textContent = s.inTransitCount || 0;
    if (document.getElementById('trDeliveredCount')) document.getElementById('trDeliveredCount').textContent = s.deliveredCount || 0;
    if (document.getElementById('trAlertCount')) document.getElementById('trAlertCount').textContent = (Number(s.dueSoonCount || 0) + Number(s.overdueCount || 0));
    if (document.getElementById('trBalanceDue')) document.getElementById('trBalanceDue').textContent = `${formatTransportEtb(s.unpaidFreightEtb ?? s.balanceDueEtb ?? 0)} ETB`;

    renderTransportTable(cachedTransportDispatches);
  } catch (err) {
    console.error(err);
    tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-rose-500 font-medium">Error loading transport dispatches.</td></tr>`;
  }
}

function renderTransportTable(dispatches) {
  const tbody = document.getElementById('transportTableBody');
  if (!tbody) return;

  if (!dispatches || dispatches.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="py-10 text-center text-slate-400">No transport dispatches recorded yet. Click <span class="font-bold text-[#0284c7]">New Transport Dispatch</span> to add one.</td></tr>`;
    refreshIcons();
    return;
  }

  tbody.innerHTML = dispatches.map(d => {
    const isPaid = (d.paymentStatus || 'UNPAID').toUpperCase() === 'PAID';
    const isDelivered = (d.status || '').toUpperCase() === 'DELIVERED';
    const docsCnt = countCheckedDocs(d);
    const docsBadge = docsCnt === 6
      ? `<span class="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[10px]">6/6 Docs</span>`
      : `<span class="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-bold text-[10px]">${docsCnt}/6 Docs</span>`;

    const qty = Number(d.quintals || 0);
    const rate = Number(d.ratePerQuintal || 0);
    const ret = Number(d.retentionEtb || 0);
    const tariffText = (qty > 0 || rate > 0 || ret > 0)
      ? `${qty.toLocaleString()} × ${rate.toLocaleString()}${ret > 0 ? ` + ${ret.toLocaleString()}` : ''}`
      : 'Direct Total';

    const freight = Number(d.totalFreightEtb || 0);
    const accLines = [
      d.accountNumber1 ? `A1: ${escapeHtml(d.accountNumber1)}` : '',
      d.accountNumber2 ? `A2: ${escapeHtml(d.accountNumber2)}` : ''
    ].filter(Boolean).join('<br>');

    const tripBadge = isDelivered
      ? `<span class="inline-block px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[9px] font-bold">Delivered</span>`
      : `<span class="inline-block px-1.5 py-0.5 rounded bg-sky-50 text-[#0284c7] text-[9px] font-bold">In Transit</span>`;

    const photoBtn = d.attachment?.dataUrl
      ? `<button type="button" onclick="openViewAttachmentModal('transport', '${d.id}')" title="View Photo" class="px-1.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 text-[10px] font-bold cursor-pointer"><i data-lucide="image" class="w-3 h-3"></i></button>`
      : '';

    return `
      <tr class="hover:bg-slate-50/70 transition">
        <td class="py-3 px-3 align-top">
          <div class="font-bold text-[#0284c7]">${escapeHtml(d.fileRef || 'Unlinked')}</div>
          <div class="font-mono font-bold text-slate-800 text-[11px] mt-0.5">${escapeHtml(d.truckPlate || '—')}</div>
          <div class="text-[10px] text-slate-500 mt-0.5">WB: ${escapeHtml(d.waybillNo || '—')} ${tripBadge}</div>
        </td>
        <td class="py-3 px-3 align-top">
          <div class="font-semibold text-slate-900">${escapeHtml(d.ownerName || d.driverName || '—')}</div>
          ${(d.ownerPhone || d.driverPhone) ? `<div class="text-[10px] font-mono text-slate-500">${escapeHtml(d.ownerPhone || d.driverPhone)}</div>` : ''}
          ${accLines ? `<div class="text-[10px] font-mono text-slate-600 mt-0.5">${accLines}</div>` : ''}
        </td>
        <td class="py-3 px-3 align-top">
          <div class="font-semibold text-slate-800">${escapeHtml(d.placeOfDelivery || d.route || '—')}</div>
          <div class="text-[10px] text-slate-500 mt-0.5">Recv: ${escapeHtml(d.docReceivingDate || d.dispatchDate || '—')}</div>
          <div class="mt-1">${docsBadge}</div>
        </td>
        <td class="py-3 px-3 align-top">
          <div class="font-mono text-[11px] text-slate-700 font-semibold">${tariffText}</div>
          ${d.docReceivedBy ? `<div class="text-[10px] text-slate-400 mt-0.5">By: ${escapeHtml(d.docReceivedBy)}</div>` : ''}
        </td>
        <td class="py-3 px-3 align-top text-right font-extrabold text-slate-900 tabular-nums whitespace-nowrap">${formatTransportEtb(freight)} ETB</td>
        <td class="py-3 px-3 align-top text-center">
          <div>${renderCountdownBadge(d)}</div>
          ${!isPaid && d.paymentDueDate ? `<div class="text-[10px] text-slate-400 mt-1">Due: ${escapeHtml(d.paymentDueDate)}</div>` : ''}
          ${isPaid && d.paidDate ? `<div class="text-[10px] text-emerald-600 mt-1">Paid: ${escapeHtml(d.paidDate)}</div>` : ''}
        </td>
        <td class="py-3 px-3 align-top text-center">
          <div class="inline-flex items-center gap-1 flex-wrap justify-center">
            ${!isPaid ? `<button type="button" onclick="markTransportPaid('${d.id}')" class="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer">Mark Paid</button>` : ''}
            <button type="button" onclick="printTransportReceivingForm('${d.id}')" title="Print Receiving Form" class="px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[10px] font-bold cursor-pointer">Print</button>
            ${photoBtn}
            <button type="button" onclick="editTransportDispatch('${d.id}')" title="Edit" class="px-2 py-1 rounded bg-sky-50 text-sky-700 hover:bg-sky-100 text-[10px] font-bold cursor-pointer">Edit</button>
            <button type="button" onclick="deleteTransportDispatch('${d.id}')" title="Delete" class="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 cursor-pointer">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  refreshIcons();
}

function resetNewTransportForm() {
  editingTransportId = null;
  const fields = [
    'trFileRefInput', 'trContainerInput', 'trWaybillInput', 'trTruckPlateInput',
    'trPlaceOfDeliveryInput', 'trDeliveryDateInput', 'trOwnerNameInput', 'trOwnerPhoneInput',
    'trRemarksInput', 'trAccount1Input', 'trAccount2Input', 'trDocReceivedByInput',
    'trDocReceiverPhoneInput', 'trQuintalQtyInput', 'trQuintalRateInput', 'trRetentionEtbInput',
    'trTotalFreightInput'
  ];
  fields.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const docChecks = ['trDocWayBill', 'trDocFreightOrder', 'trDocGalafy', 'trDocInterchange', 'trDocLibray', 'trDocReceipt'];
  docChecks.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.checked = false;
  });
  const today = new Date().toISOString().split('T')[0];
  if (document.getElementById('trRouteInput')) document.getElementById('trRouteInput').value = 'Djibouti -> Mojo';
  if (document.getElementById('trDispatchDateInput')) document.getElementById('trDispatchDateInput').value = today;
  if (document.getElementById('trDocReceivingDateInput')) document.getElementById('trDocReceivingDateInput').value = today;
  if (document.getElementById('trStatusInput')) document.getElementById('trStatusInput').value = 'IN_TRANSIT';
  if (document.getElementById('trPaymentStatusInput')) document.getElementById('trPaymentStatusInput').value = 'UNPAID';
  const hint = document.getElementById('trTariffFormulaHint');
  if (hint) hint.textContent = 'Formula: (Cargo Qty × Rate per Quintal) + Retention = Total Freight (ETB)';
  const syncEl = document.getElementById('trSyncJobExpenseInput');
  if (syncEl) syncEl.checked = false;
  const syncRow = document.getElementById('trSyncJobExpenseRow');
  if (syncRow) syncRow.classList.remove('hidden');
  const titleEl = document.getElementById('newTransportTitle');
  if (titleEl) titleEl.textContent = 'New Transport Dispatch & Receiving Form';
  const btnEl = document.getElementById('newTransportSubmitBtn');
  if (btnEl) btnEl.textContent = 'Save Transport Dispatch';
  clearAttachment('transport');
}

function editTransportDispatch(id) {
  const d = (cachedTransportDispatches || []).find(x => x.id === id);
  if (!d) return;

  switchView('newtransport');
  editingTransportId = d.id;

  const setVal = (elId, val) => { const el = document.getElementById(elId); if (el) el.value = val ?? ''; };
  setVal('trFileRefInput', d.fileRef || '');
  setVal('trContainerInput', d.containerNumber || '');
  setVal('trWaybillInput', d.waybillNo || '');
  setVal('trTruckPlateInput', d.truckPlate || '');
  setVal('trPlaceOfDeliveryInput', d.placeOfDelivery || '');
  setVal('trDocReceivingDateInput', d.docReceivingDate || d.dispatchDate || '');
  setVal('trDispatchDateInput', d.dispatchDate || '');
  setVal('trRouteInput', d.route || 'Djibouti -> Mojo');
  setVal('trStatusInput', (d.status || 'IN_TRANSIT').toUpperCase());
  setVal('trDeliveryDateInput', d.deliveryDate || '');
  setVal('trPaymentStatusInput', (d.paymentStatus || 'UNPAID').toUpperCase());
  setVal('trOwnerNameInput', d.ownerName || d.driverName || '');
  setVal('trOwnerPhoneInput', d.ownerPhone || d.driverPhone || '');
  setVal('trRemarksInput', d.remarks || '');
  setVal('trAccount1Input', d.accountNumber1 || '');
  setVal('trAccount2Input', d.accountNumber2 || '');
  setVal('trDocReceivedByInput', d.docReceivedBy || '');
  setVal('trDocReceiverPhoneInput', d.docReceiverPhone || '');
  setVal('trQuintalQtyInput', d.quintals || '');
  setVal('trQuintalRateInput', d.ratePerQuintal || '');
  setVal('trRetentionEtbInput', d.retentionEtb || '');
  setVal('trTotalFreightInput', d.totalFreightEtb || '');

  const c = getDocsChecklistFromDispatch(d);
  if (document.getElementById('trDocWayBill')) document.getElementById('trDocWayBill').checked = c.truckWayBill;
  if (document.getElementById('trDocFreightOrder')) document.getElementById('trDocFreightOrder').checked = c.freightOrder;
  if (document.getElementById('trDocGalafy')) document.getElementById('trDocGalafy').checked = c.galafyPaper;
  if (document.getElementById('trDocInterchange')) document.getElementById('trDocInterchange').checked = c.interchange;
  if (document.getElementById('trDocLibray')) document.getElementById('trDocLibray').checked = c.librayCopy;
  if (document.getElementById('trDocReceipt')) document.getElementById('trDocReceipt').checked = c.receipt;

  autoCalcFreightTariff();
  if (d.totalFreightEtb) {
    const tf = document.getElementById('trTotalFreightInput');
    if (tf && !Number(d.quintals) && !Number(d.ratePerQuintal)) tf.value = d.totalFreightEtb;
  }

  const syncRow = document.getElementById('trSyncJobExpenseRow');
  if (syncRow) syncRow.classList.add('hidden');
  const titleEl = document.getElementById('newTransportTitle');
  if (titleEl) titleEl.textContent = `Edit Dispatch & Receiving Form (${d.truckPlate || d.waybillNo || d.fileRef})`;
  const btnEl = document.getElementById('newTransportSubmitBtn');
  if (btnEl) btnEl.textContent = 'Update Dispatch';
}

async function submitTransportDispatch() {
  const truckPlate = document.getElementById('trTruckPlateInput')?.value.trim() || '';
  const waybillNo = document.getElementById('trWaybillInput')?.value.trim() || '';

  if (!truckPlate && !waybillNo) {
    alert('Please enter at least a Plate No or Waybill #');
    return;
  }

  const qty = Number(document.getElementById('trQuintalQtyInput')?.value || 0);
  const rate = Number(document.getElementById('trQuintalRateInput')?.value || 0);
  const retention = Number(document.getElementById('trRetentionEtbInput')?.value || 0);
  const rawTotal = Number(document.getElementById('trTotalFreightInput')?.value || 0);
  const totalFreightEtb = rawTotal > 0 ? rawTotal : Number(((qty * rate) + retention).toFixed(2));
  const today = new Date().toISOString().split('T')[0];
  const paymentStatus = document.getElementById('trPaymentStatusInput')?.value || 'UNPAID';

  const existing = editingTransportId ? (cachedTransportDispatches || []).find(x => x.id === editingTransportId) : null;
  const payload = {
    fileRef: document.getElementById('trFileRefInput')?.value.trim() || '',
    containerNumber: document.getElementById('trContainerInput')?.value.trim() || '',
    waybillNo,
    truckPlate,
    ownerName: document.getElementById('trOwnerNameInput')?.value.trim() || '',
    ownerPhone: document.getElementById('trOwnerPhoneInput')?.value.trim() || '',
    driverName: document.getElementById('trOwnerNameInput')?.value.trim() || '',
    driverPhone: document.getElementById('trOwnerPhoneInput')?.value.trim() || '',
    placeOfDelivery: document.getElementById('trPlaceOfDeliveryInput')?.value.trim() || '',
    docReceivingDate: document.getElementById('trDocReceivingDateInput')?.value || today,
    dispatchDate: document.getElementById('trDispatchDateInput')?.value || today,
    route: document.getElementById('trRouteInput')?.value.trim() || 'Djibouti -> Mojo',
    status: document.getElementById('trStatusInput')?.value || 'IN_TRANSIT',
    deliveryDate: document.getElementById('trDeliveryDateInput')?.value || '',
    paymentStatus,
    paidDate: paymentStatus === 'PAID' ? (existing?.paidDate || today) : '',
    accountNumber1: document.getElementById('trAccount1Input')?.value.trim() || '',
    accountNumber2: document.getElementById('trAccount2Input')?.value.trim() || '',
    docReceivedBy: document.getElementById('trDocReceivedByInput')?.value.trim() || '',
    docReceiverPhone: document.getElementById('trDocReceiverPhoneInput')?.value.trim() || '',
    docsChecklist: {
      truckWayBill: Boolean(document.getElementById('trDocWayBill')?.checked),
      freightOrder: Boolean(document.getElementById('trDocFreightOrder')?.checked),
      galafyPaper: Boolean(document.getElementById('trDocGalafy')?.checked),
      interchange: Boolean(document.getElementById('trDocInterchange')?.checked),
      librayCopy: Boolean(document.getElementById('trDocLibray')?.checked),
      receipt: Boolean(document.getElementById('trDocReceipt')?.checked)
    },
    quintals: qty,
    ratePerQuintal: rate,
    retentionEtb: retention,
    totalFreightEtb,
    advancePaidEtb: 0,
    remarks: document.getElementById('trRemarksInput')?.value.trim() || '',
    syncToJobExpenses: Boolean(document.getElementById('trSyncJobExpenseInput')?.checked),
    attachment: pendingAttachments.transport || (existing ? existing.attachment : null)
  };

  try {
    const url = editingTransportId ? `/api/transport/${editingTransportId}` : '/api/transport';
    const method = editingTransportId ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to save transport dispatch');

    editingTransportId = null;
    clearAttachment('transport');
    showToast('✅ Transport dispatch & receiving form saved!', 'success');
    switchView('transport');
  } catch (err) {
    console.error(err);
    alert(err.message || 'Error saving dispatch');
  }
}

async function markTransportPaid(id) {
  if (!confirm('Mark this transport dispatch freight as PAID? This will stop the 30-day countdown timer.')) return;
  try {
    const today = new Date().toISOString().split('T')[0];
    const res = await fetch(`/api/transport/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentStatus: 'PAID', paidDate: today })
    });
    if (!res.ok) throw new Error('Failed to mark as paid');
    showToast('✅ Transport freight marked as PAID!', 'success');
    const ovVisible = !document.getElementById('view-transport-overview')?.classList.contains('hidden');
    if (ovVisible) await loadTransportOverview();
    else await loadTransportDispatches();
  } catch (err) {
    console.error(err);
    alert('Failed to mark transport dispatch as paid');
  }
}

async function markTransportDelivered(id) {
  try {
    const today = new Date().toISOString().split('T')[0];
    const res = await fetch(`/api/transport/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'DELIVERED', deliveryDate: today })
    });
    if (!res.ok) throw new Error('Failed to update status');
    loadTransportDispatches();
  } catch (err) {
    console.error(err);
    alert('Failed to mark delivered');
  }
}

async function deleteTransportDispatch(id) {
  if (!confirm('Delete this transport dispatch record?')) return;
  try {
    const res = await fetch(`/api/transport/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete dispatch');
    const ovVisible = !document.getElementById('view-transport-overview')?.classList.contains('hidden');
    if (ovVisible) await loadTransportOverview();
    else await loadTransportDispatches();
  } catch (err) {
    console.error(err);
    alert('Failed to delete dispatch');
  }
}

function printTransportReceivingForm(id) {
  const d = (cachedTransportDispatches || []).find(x => x.id === id);
  if (!d) return alert('Dispatch record not found.');
  const c = getDocsChecklistFromDispatch(d);
  const checkRow = (num, label, val) => `
    <tr>
      <td style="border:1px solid #cbd5e1;padding:6px 10px;width:44px;font-weight:700;text-align:center;">${num}</td>
      <td style="border:1px solid #cbd5e1;padding:6px 10px;font-weight:600;">${label}</td>
      <td style="border:1px solid #cbd5e1;padding:6px 10px;width:90px;text-align:center;font-weight:700;color:${val ? '#047857' : '#94a3b8'};">${val ? '☑ Yes' : '☐ No'}</td>
    </tr>`;
  const qty = Number(d.quintals || 0);
  const rate = Number(d.ratePerQuintal || 0);
  const ret = Number(d.retentionEtb || 0);
  const total = Number(d.totalFreightEtb || ((qty * rate) + ret));
  const isPaid = (d.paymentStatus || 'UNPAID').toUpperCase() === 'PAID';
  const win = window.open('', '_blank', 'width=850,height=950');
  if (!win) return alert('Please allow pop-ups to print the Transport Document Receiving Form.');
  win.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Transport Document Receiving Form — ${escapeHtml(d.truckPlate || d.fileRef || '')}</title>
        <style>
          body { font-family: Arial, sans-serif; color: #0f172a; padding: 28px; max-width: 780px; margin: 0 auto; }
          .hdr { border-bottom: 3px solid #0284c7; padding-bottom: 12px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-start; }
          .badge { display: inline-block; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 800; border: 2px solid ${isPaid ? '#059669' : '#dc2626'}; color: ${isPaid ? '#047857' : '#b91c1c'}; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
          .grid td { border: 1px solid #cbd5e1; padding: 8px 10px; }
          .lbl { color: #64748b; font-size: 11px; text-transform: uppercase; font-weight: 700; display: block; margin-bottom: 2px; }
          .val { font-weight: 700; font-size: 13px; }
          .calc { background: #f8fafc; border: 1px solid #0284c7; border-radius: 8px; padding: 12px 16px; margin-top: 16px; font-size: 14px; }
          .sig { display: flex; justify-content: space-between; margin-top: 40px; font-size: 12px; }
          .sig div { width: 45%; border-top: 1px solid #334155; padding-top: 6px; text-align: center; }
        </style>
      </head>
      <body>
        <div class="hdr">
          <div>
            <h1 style="margin:0;font-size:20px;color:#0284c7;">NOHADA TRADING PLC</h1>
            <div style="font-size:12px;color:#475569;margin-top:3px;">Transport Document Receiving Form</div>
            <div style="font-size:11px;color:#64748b;margin-top:2px;">File Ref No.: <strong>${escapeHtml(d.fileRef || '—')}</strong> · Waybill: <strong>${escapeHtml(d.waybillNo || '—')}</strong></div>
          </div>
          <div style="text-align:right;">
            <div class="badge">${isPaid ? 'PAID' : 'UNPAID (30-DAY CREDIT)'}</div>
            <div style="font-size:11px;color:#475569;margin-top:6px;">Plate No: <strong>${escapeHtml(d.truckPlate || '—')}</strong></div>
          </div>
        </div>

        <table class="grid">
          <tr>
            <td><span class="lbl">1. Name of Owner / Driver</span><span class="val">${escapeHtml(d.ownerName || d.driverName || '—')}</span></td>
            <td><span class="lbl">Tel No</span><span class="val">${escapeHtml(d.ownerPhone || d.driverPhone || '—')}</span></td>
          </tr>
          <tr>
            <td><span class="lbl">Place of Delivery</span><span class="val">${escapeHtml(d.placeOfDelivery || d.route || '—')}</span></td>
            <td><span class="lbl">Doc Receiving Date</span><span class="val">${escapeHtml(d.docReceivingDate || d.dispatchDate || '—')}</span></td>
          </tr>
          <tr>
            <td><span class="lbl">Account Number 1</span><span class="val">${escapeHtml(d.accountNumber1 || '—')}</span></td>
            <td><span class="lbl">Account Number 2</span><span class="val">${escapeHtml(d.accountNumber2 || '—')}</span></td>
          </tr>
          <tr>
            <td><span class="lbl">Doc Received By</span><span class="val">${escapeHtml(d.docReceivedBy || '—')}</span></td>
            <td><span class="lbl">Receiver Tel No</span><span class="val">${escapeHtml(d.docReceiverPhone || '—')}</span></td>
          </tr>
          <tr>
            <td><span class="lbl">Payment Due Date (30 Days)</span><span class="val">${escapeHtml(d.paymentDueDate || '—')}</span></td>
            <td><span class="lbl">Container #</span><span class="val">${escapeHtml(d.containerNumber || '—')}</span></td>
          </tr>
        </table>

        <h3 style="margin:18px 0 6px;font-size:13px;text-transform:uppercase;color:#334155;">Document Checklist</h3>
        <table>
          <thead>
            <tr style="background:#f1f5f9;">
              <th style="border:1px solid #cbd5e1;padding:6px 10px;">#</th>
              <th style="border:1px solid #cbd5e1;padding:6px 10px;text-align:left;">Document Name</th>
              <th style="border:1px solid #cbd5e1;padding:6px 10px;">Yes / No</th>
            </tr>
          </thead>
          <tbody>
            ${checkRow(1, 'Transport Way Bill', c.truckWayBill)}
            ${checkRow(2, 'Freight Order', c.freightOrder)}
            ${checkRow(3, 'Galafy Paper', c.galafyPaper)}
            ${checkRow(4, 'Interchange', c.interchange)}
            ${checkRow(5, 'Libray Copy', c.librayCopy)}
            ${checkRow(6, 'Receipt', c.receipt)}
          </tbody>
        </table>

        <div class="calc">
          <div style="font-size:11px;font-weight:700;color:#475569;text-transform:uppercase;margin-bottom:4px;">Freight Tariff Calculation</div>
          <div>${qty.toLocaleString()} Qnt × ${rate.toLocaleString()} ETB + ${ret.toLocaleString()} ETB Retention = <strong style="color:#0284c7;font-size:16px;">${formatTransportEtb(total)} ETB</strong></div>
          ${d.remarks ? `<div style="font-size:11px;color:#475569;margin-top:6px;">Remarks: ${escapeHtml(d.remarks)}</div>` : ''}
        </div>

        <div class="sig">
          <div>Prepared / Received By (${escapeHtml(d.docReceivedBy || '________________')})</div>
          <div>Approved By / Authorized Stamp</div>
        </div>
        <script>setTimeout(() => { window.print(); }, 300);</script>
      </body>
    </html>
  `);
  win.document.close();
}

// -----------------------------------------------------------------------------
// MODULE 2: OFFICE PETTY CASH (GEBI / WOCHI - TELEBIRR & CASH BOX)
// -----------------------------------------------------------------------------
let cachedPettyCashEntries = [];

async function loadPettyCash() {
  try {
    const account = document.getElementById('pcAccountFilter')?.value || 'ALL';
    const type = document.getElementById('pcTypeFilter')?.value || 'ALL';
    const search = (document.getElementById('pcSearchInput')?.value || '').trim();

    let url = `/api/finance/petty-cash?account=${encodeURIComponent(account)}&type=${encodeURIComponent(type)}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;

    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      cachedPettyCashEntries = data.entries || [];
      const sum = data.summary || {};
      if (document.getElementById('pcTotalGebi')) {
        document.getElementById('pcTotalGebi').textContent = `${Number(sum.totalGebi || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} ETB`;
      }
      if (document.getElementById('pcTotalWochi')) {
        document.getElementById('pcTotalWochi').textContent = `${Number(sum.totalWochi || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} ETB`;
      }
      if (document.getElementById('pcNetBalance')) {
        document.getElementById('pcNetBalance').textContent = `${Number(sum.balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} ETB`;
      }
      renderPettyCashTable(cachedPettyCashEntries);
    }
  } catch (err) {
    console.error('Error loading petty cash:', err);
  }
}

function renderPettyCashTable(entries) {
  const tbody = document.getElementById('pettyCashTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (!entries || entries.length === 0) {
    tbody.innerHTML = `<tr><td colspan="10" class="text-center py-8 text-slate-400 italic">No petty cash (GEBI/WOCHI) entries recorded yet. Click "+ Record GEBI" or "+ Record WOCHI" above.</td></tr>`;
    refreshIcons();
    return;
  }

  entries.forEach(item => {
    const isGebi = item.entryType === 'GEBI';
    const typeBadge = isGebi
      ? `<span class="badge-pill badge-paid">GEBI (+)</span>`
      : `<span class="badge-pill badge-due">WOCHI (-)</span>`;
    const linkedBtn = item.linkedJobRef
      ? `<button onclick="openPettyCashLinkedJob('${item.linkedJobRef.replace(/'/g, "\\'")}')" class="font-mono text-xs font-bold text-sky-700 hover:underline bg-sky-50 px-2 py-0.5 rounded">${item.linkedJobRef}</button>`
      : `<span class="text-slate-400">—</span>`;
    const photoBtn = item.attachment?.dataUrl
      ? `<button onclick="openViewAttachmentModal('petty', '${item.id}')" class="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-2 py-0.5 rounded">
           <i data-lucide="image" class="w-3 h-3"></i>
           <span>View Photo</span>
         </button>`
      : '';

    const tr = document.createElement('tr');
    tr.className = 'border-b border-slate-100 hover:bg-slate-50';
    tr.innerHTML = `
      <td class="font-semibold text-slate-700">${item.date || ''}</td>
      <td>${typeBadge}</td>
      <td><span class="bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-semibold">${item.accountSource || 'Abmehut Telebirr'}</span></td>
      <td>
        <div class="font-bold text-slate-800">${isGebi ? (item.fromPerson || 'Office') : (item.category || 'Expense')}</div>
      </td>
      <td>${item.description || ''}</td>
      <td class="text-center tabular-nums">${item.qty || 1}</td>
      <td class="text-right tabular-nums font-black ${isGebi ? 'text-emerald-700' : 'text-rose-700'}">
        ${isGebi ? '+' : '-'}${Number(item.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} ETB
      </td>
      <td>${linkedBtn}</td>
      <td>
        <div class="text-[11px] text-rose-700 font-medium">${item.nbNote || ''}</div>
        ${photoBtn}
      </td>
      <td class="text-center">
        <div class="inline-flex items-center gap-1">
          <button onclick="editPettyCashEntry('${item.id}')" class="px-2 py-0.5 rounded bg-sky-50 text-sky-700 hover:bg-sky-100 text-[10px] font-bold transition" title="Edit Entry">
            Edit
          </button>
          <button onclick="deletePettyCashEntry('${item.id}')" class="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 transition" title="Delete Entry">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  refreshIcons();
}

let editingPettyCashId = null;

function openPettyCashLinkedJob(ref) {
  switchView('jobs');
  const q = document.getElementById('tableQuickSearch');
  if (q) {
    q.value = ref;
    handleQuickSearch();
  }
}

function openPettyCashModal(entryType = 'WOCHI') {
  editingPettyCashId = null;
  const isGebi = entryType === 'GEBI';
  document.getElementById('pcEntryTypeInput').value = entryType;
  document.getElementById('pcModalTitle').textContent = isGebi ? 'Record GEBI (Cash / Telebirr In)' : 'Record WOCHI (Office / Courier Expense)';
  document.getElementById('pcDateInput').value = new Date().toISOString().split('T')[0];
  document.getElementById('pcFromPersonInput').value = '';
  document.getElementById('pcDescriptionInput').value = '';
  document.getElementById('pcQtyInput').value = '1';
  document.getElementById('pcAmountInput').value = '';
  document.getElementById('pcLinkedJobInput').value = '';
  document.getElementById('pcNbInput').value = '';

  const gebiRow = document.getElementById('pcGebiFromRow');
  const wochiRow = document.getElementById('pcWochiCategoryRow');
  if (gebiRow) gebiRow.classList.toggle('hidden', !isGebi);
  if (wochiRow) wochiRow.classList.toggle('hidden', isGebi);

  clearAttachment('petty');
  document.getElementById('modalPettyCash').classList.remove('hidden');
  refreshIcons();
}

function editPettyCashEntry(id) {
  const item = (cachedPettyCashEntries || []).find(x => x.id === id);
  if (!item) return;

  const entryType = (item.entryType || 'WOCHI').toUpperCase();
  openPettyCashModal(entryType);
  editingPettyCashId = item.id;

  document.getElementById('pcModalTitle').textContent = `Edit ${entryType} Entry`;
  document.getElementById('pcDateInput').value = item.date || '';
  if (document.getElementById('pcAccountInput')) document.getElementById('pcAccountInput').value = item.accountSource || 'Abmehut Telebirr';
  document.getElementById('pcFromPersonInput').value = item.fromPerson || '';
  if (document.getElementById('pcCategoryInput') && item.category) document.getElementById('pcCategoryInput').value = item.category;
  document.getElementById('pcDescriptionInput').value = item.description || '';
  document.getElementById('pcQtyInput').value = item.qty || 1;
  document.getElementById('pcAmountInput').value = item.amount || '';
  document.getElementById('pcLinkedJobInput').value = item.linkedJobRef || '';
  document.getElementById('pcNbInput').value = item.nbNote || '';
}

async function submitPettyCashEntry() {
  const entryType = document.getElementById('pcEntryTypeInput').value || 'WOCHI';
  const date = document.getElementById('pcDateInput').value;
  const accountSource = document.getElementById('pcAccountInput').value;
  const fromPerson = document.getElementById('pcFromPersonInput').value.trim();
  const category = document.getElementById('pcCategoryInput').value;
  const description = document.getElementById('pcDescriptionInput').value.trim();
  const qty = Number(document.getElementById('pcQtyInput').value) || 1;
  const amount = Number(document.getElementById('pcAmountInput').value) || 0;
  const linkedJobRef = document.getElementById('pcLinkedJobInput').value.trim();
  const nbNote = document.getElementById('pcNbInput').value.trim();

  if (amount <= 0) {
    alert('Please enter a valid ETB amount.');
    return;
  }
  if (entryType === 'GEBI' && !fromPerson) {
    alert('Please enter who the cash/Telebirr was received from.');
    return;
  }
  if (entryType === 'WOCHI' && !description) {
    alert('Please enter an expense description.');
    return;
  }

  try {
    const existing = editingPettyCashId ? (cachedPettyCashEntries || []).find(x => x.id === editingPettyCashId) : null;
    const url = editingPettyCashId ? `/api/finance/petty-cash/${editingPettyCashId}` : '/api/finance/petty-cash';
    const method = editingPettyCashId ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date, entryType, accountSource, fromPerson,
        category: entryType === 'GEBI' ? 'Cash In (GEBI)' : category,
        description: description || `Cash received from ${fromPerson}`,
        qty, amount, linkedJobRef, nbNote,
        attachment: pendingAttachments.petty || (existing ? existing.attachment : null)
      })
    });
    if (res.ok) {
      const wasEditing = Boolean(editingPettyCashId);
      editingPettyCashId = null;
      clearAttachment('petty');
      closeModal('modalPettyCash');
      await loadPettyCash();
      alert(wasEditing ? `✅ ${entryType} entry updated!` : `✅ ${entryType} entry (${amount.toLocaleString()} ETB) recorded!`);
    }
  } catch (err) {
    console.error('Error saving petty cash:', err);
  }
}

async function deletePettyCashEntry(id) {
  if (!confirm('Delete this petty cash entry?')) return;
  try {
    const res = await fetch(`/api/finance/petty-cash/${id}`, { method: 'DELETE' });
    if (res.ok) await loadPettyCash();
  } catch (err) {
    console.error('Error deleting petty cash:', err);
  }
}

// -----------------------------------------------------------------------------
// 9a. DJIBOUTI COST SHEET (ONLY DJ / 2026 DJ LOADING / HALAL PAYMENT)
// -----------------------------------------------------------------------------
let cachedDjJobs = [];
let activeDjModalJobId = null;

async function loadDjSheet() {
  try {
    const res = await fetch('/api/jobs');
    if (res.ok) {
      cachedDjJobs = await res.json();
      renderDjSheetTable();
    }
  } catch (err) {
    console.error('Error loading DJ sheet:', err);
  }
}

let cachedShipmentJobs = [];
let selectedShipmentLabel = '';

async function loadShipmentView(preselectJobId = null) {
  try {
    const res = await fetch('/api/jobs');
    if (res.ok) {
      cachedShipmentJobs = await res.json();
      const hiddenEl = document.getElementById('shipmentJobRefSelect');
      const currentVal = preselectJobId || hiddenEl?.value || (activeCockpitJob?.id) || (cachedShipmentJobs[0]?.id || '');
      if (currentVal && cachedShipmentJobs.some(j => j.id === currentVal)) {
        await selectShipmentJobRef(currentVal, false);
      } else {
        await loadShipmentForRef('');
      }
      filterShipmentRefDropdown(true);
      refreshIcons();
    }
  } catch (err) {
    console.error('Error loading shipment view:', err);
  }
}

function jumpToShipmentForJob(jobId) {
  switchView('shipment');
  loadShipmentView(jobId);
}

async function openShipmentRefDropdown(forceShowAll = true) {
  const dd = document.getElementById('shipmentRefDropdown');
  const inp = document.getElementById('shipmentRefSearchInput');
  if (!dd) return;
  if (!cachedShipmentJobs.length) {
    try {
      const res = await fetch('/api/jobs');
      if (res.ok) cachedShipmentJobs = await res.json();
    } catch (e) { /* ignore */ }
  }
  if (forceShowAll && inp && inp.value === selectedShipmentLabel) {
    inp.select();
  }
  filterShipmentRefDropdown(forceShowAll);
  dd.classList.remove('hidden');
}

function toggleShipmentRefDropdown() {
  const dd = document.getElementById('shipmentRefDropdown');
  if (!dd) return;
  if (dd.classList.contains('hidden')) {
    openShipmentRefDropdown(true);
    document.getElementById('shipmentRefSearchInput')?.focus();
  } else {
    dd.classList.add('hidden');
  }
}

function filterShipmentRefDropdown(forceShowAll = false) {
  const dd = document.getElementById('shipmentRefDropdown');
  const inp = document.getElementById('shipmentRefSearchInput');
  const activeId = document.getElementById('shipmentJobRefSelect')?.value || '';
  if (!dd) return;
  const rawVal = (inp?.value || '').trim();
  const q = (forceShowAll || rawVal === selectedShipmentLabel) ? '' : rawVal.toLowerCase();
  const list = cachedShipmentJobs.filter(j => {
    if (!q) return true;
    return (j.fileRefNumber || '').toLowerCase().includes(q)
      || (j.consignee?.name || '').toLowerCase().includes(q)
      || (j.customerName || '').toLowerCase().includes(q)
      || (j.consignee?.tin || '').toLowerCase().includes(q)
      || (j.operationPort || '').toLowerCase().includes(q)
      || (j.blNumber || '').toLowerCase().includes(q);
  });

  if (list.length === 0) {
    dd.innerHTML = `<div class="px-4 py-3 text-xs text-slate-400 italic">No Job File Ref No. matches "${escapeHtml(q)}"</div>`;
    dd.classList.remove('hidden');
    return;
  }

  dd.innerHTML = list.slice(0, 50).map(j => {
    const isSel = j.id === activeId;
    const blTag = j.blNumber && j.blNumber !== 'PENDING'
      ? `<span class="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono text-[10px] font-bold">B/L: ${escapeHtml(j.blNumber)}</span>`
      : `<span class="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px] font-bold">B/L PENDING</span>`;
    return `
      <button type="button" onclick="selectShipmentJobRef('${j.id}', true)" class="w-full text-left px-3.5 py-2.5 ${isSel ? 'bg-sky-50 border-l-4 border-[#0284c7]' : 'hover:bg-slate-50'} transition flex items-center justify-between gap-2 cursor-pointer">
        <div>
          <div class="font-extrabold text-xs text-[#0284c7]">${escapeHtml(j.fileRefNumber)} <span class="text-slate-700 font-bold">— ${escapeHtml(j.consignee?.name || j.customerName || 'N/A')}</span></div>
          <div class="text-[11px] text-slate-400 mt-0.5">TIN: ${escapeHtml(j.consignee?.tin || '—')} · Port: ${escapeHtml(j.operationPort || 'MOJ')}</div>
        </div>
        ${blTag}
      </button>
    `;
  }).join('');
  if (!forceShowAll) dd.classList.remove('hidden');
}

async function selectShipmentJobRef(jobId, closeDropdown = true) {
  const hiddenEl = document.getElementById('shipmentJobRefSelect');
  const searchEl = document.getElementById('shipmentRefSearchInput');
  const dd = document.getElementById('shipmentRefDropdown');
  if (hiddenEl) hiddenEl.value = jobId || '';
  const job = cachedShipmentJobs.find(j => j.id === jobId);
  if (searchEl && job) {
    selectedShipmentLabel = `${job.fileRefNumber} — ${job.consignee?.name || job.customerName || 'N/A'}`;
    searchEl.value = selectedShipmentLabel;
  } else {
    selectedShipmentLabel = '';
  }
  if (closeDropdown && dd) dd.classList.add('hidden');
  await loadShipmentForRef(jobId);
}

document.addEventListener('click', (e) => {
  const wrap = document.getElementById('shipmentRefComboboxWrap');
  const dd = document.getElementById('shipmentRefDropdown');
  if (wrap && dd && !wrap.contains(e.target)) {
    dd.classList.add('hidden');
  }
});

function setSelectOrOtherValue(selectId, otherId, value, defaultVal) {
  const sel = document.getElementById(selectId);
  const otherEl = document.getElementById(otherId);
  if (!sel) return;
  const val = value || defaultVal || '';
  const hasOpt = Array.from(sel.options).some(o => o.value === val);
  if (hasOpt) {
    sel.value = val;
    if (otherEl) { otherEl.classList.add('hidden'); otherEl.value = ''; }
  } else if (val) {
    sel.value = 'Other';
    if (otherEl) { otherEl.classList.remove('hidden'); otherEl.value = val; }
  } else {
    sel.value = defaultVal || sel.options[0]?.value || '';
    if (otherEl) { otherEl.classList.add('hidden'); otherEl.value = ''; }
  }
}

async function loadShipmentForRef(jobId) {
  const bar = document.getElementById('shipmentSelectedConsigneeBar');
  const clearIds = ['njBl', 'njPermitNo', 'njExporter', 'njExchangeRate', 'njCargoDesc', 'njPkgQty', 'njGrossWeight', 'njCbm', 'njContainer', 'njContainerOpeningNo', 'njSeal', 'njArrivalDate', 'njTillDate', 'njActualReturnDate', 'njDemurrageDepositUsd', 'njVessel', 'njVoyage', 'njTransportDoct'];
  const extraList = document.getElementById('njExtraContainersList');

  if (!jobId) {
    if (bar) bar.textContent = 'Select a File Ref No. on the left to view Consignee & edit Shipment Details';
    clearIds.forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    if (document.getElementById('njFreeDays')) document.getElementById('njFreeDays').value = '10';
    if (extraList) extraList.innerHTML = '';
    if (typeof updateShipmentDemurragePreview === 'function') updateShipmentDemurragePreview();
    return;
  }

  let job = cachedShipmentJobs.find(j => j.id === jobId) || cachedDjJobs.find(j => j.id === jobId);
  try {
    const res = await fetch(`/api/jobs/${jobId}`);
    if (res.ok) job = await res.json();
  } catch (e) { /* fallback to cache */ }
  if (!job) return;

  if (bar) {
    const cName = job.consignee?.name || job.customerName || 'N/A';
    const cTin = job.consignee?.tin || '—';
    const cPhone = job.consignee?.phone || '—';
    const port = job.operationPort || 'MOJ';
    const agent = (job.djAgent === 'Other' && job.djAgentOther) ? job.djAgentOther : (job.djAgent || 'Alpha');
    bar.innerHTML = `<strong>${escapeHtml(cName)}</strong> · TIN: ${escapeHtml(cTin)} · Tel: ${escapeHtml(cPhone)} · Port: <strong>${escapeHtml(port)}</strong> · Agent: <strong>${escapeHtml(agent)}</strong>`;
  }

  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
  setVal('njBl', job.blNumber && job.blNumber !== 'PENDING' ? job.blNumber : '');
  setVal('njPermitNo', job.permitNo || '');
  setSelectOrOtherValue('njMark', 'njMarkOther', job.mark, 'CY/TO CY');
  setSelectOrOtherValue('njShippingLine', 'njShippingLineOther', job.shippingLine, 'CMA CGM');
  setSelectOrOtherValue('njDeliveryTerms', 'njDeliveryTermsOther', job.deliveryTerms, 'FOB');
  setVal('njExporter', job.exporterName || '');
  setVal('njExchangeRate', job.exchangeRate || '');
  setVal('njCargoDesc', job.cargoDescription || '');
  setVal('njPkgQty', job.packageQty || '');
  setVal('njGrossWeight', job.grossWeightKg || '');
  setVal('njCbm', job.cbm || '');
  setVal('njContainer', job.containerNumber && job.containerNumber !== 'PENDING' ? job.containerNumber : '');
  setVal('njContainerOpeningNo', job.containerOpeningNo || '');
  setVal('njContainerType', job.containerType || "1*20' GP");
  setVal('njSeal', job.sealNumber || '');
  setVal('njArrivalDate', job.arrivalDate || '');
  setVal('njFreeDays', job.freeDaysRemaining ?? 10);
  setVal('njTillDate', job.tillDate || job.predictedReturnDate || '');
  setVal('njActualReturnDate', job.actualReturnDate || '');
  setVal('njDemurrageDepositUsd', job.demurrageDepositUsd || '');
  setVal('njVessel', job.vesselName || '');
  setVal('njVoyage', job.voyageNumber || '');
  setVal('njTransportDoct', job.transportDoct || '');

  if (extraList) {
    extraList.innerHTML = '';
    const extra = Array.isArray(job.containers) ? job.containers.slice(1) : [];
    extra.forEach(c => {
      if (typeof addExtraContainerRow === 'function') addExtraContainerRow();
      const rows = extraList.querySelectorAll('.nj-extra-ctr-row');
      const lastRow = rows[rows.length - 1];
      if (lastRow) {
        const numIn = lastRow.querySelector('.nj-ctr-num');
        const typeIn = lastRow.querySelector('.nj-ctr-type');
        const sealIn = lastRow.querySelector('.nj-ctr-seal');
        if (numIn) numIn.value = c.containerNumber || '';
        if (typeIn && c.containerType) typeIn.value = c.containerType;
        if (sealIn) sealIn.value = c.sealNumber || '';
      }
    });
  }
  if (job.arrivalDate) {
    autoCalcNewJobTillDate();
  } else {
    updateShipmentDemurragePreview();
  }
}

function updateShipmentDemurragePreview() {
  const box = document.getElementById('shipmentDemurragePreviewBox');
  if (!box) return;
  if (typeof window.calculateDemurrage !== 'function') {
    box.innerHTML = '';
    return;
  }
  const arr = document.getElementById('njArrivalDate')?.value || '';
  const act = document.getElementById('njActualReturnDate')?.value || '';
  const dep = Number(document.getElementById('njDemurrageDepositUsd')?.value) || 0;
  const freeDays = document.getElementById('njFreeDays')?.value ?? 10;
  const line = document.getElementById('njShippingLine')?.value || 'CMA CGM';
  const ctrType = document.getElementById('njContainerType')?.value || "1*20' GP";
  const extraCount = document.querySelectorAll('#njExtraContainersList .nj-extra-ctr-row').length;
  const containerCount = 1 + extraCount;

  if (!arr) {
    box.innerHTML = `<div class="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2 text-[11px] text-slate-500">Enter Container Arrival Date &amp; Free Days to auto-calculate Free Expiry Date, then enter Actual Return Date for demurrage settlement.</div>`;
    return;
  }

  const r = window.calculateDemurrage({
    shippingLine: line,
    containerType: ctrType,
    containerCount,
    arrivalDate: arr,
    freeDays,
    actualReturnDate: act,
    depositUsd: dep
  });

  const tillEl = document.getElementById('njTillDate');
  if (tillEl && r.freeExpiryDate) tillEl.value = r.freeExpiryDate;

  const badgeCls = r.status === 'REFUND_DUE'
    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
    : r.status === 'EXTRA_PAYABLE'
      ? 'bg-rose-100 text-rose-800 border-rose-300'
      : 'bg-slate-100 text-slate-700 border-slate-300';

  box.innerHTML = `
    <div class="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
      <div class="flex flex-wrap items-center gap-3 text-slate-700">
        <span>Line: <strong class="text-slate-900">${escapeHtml(r.shippingLine)}</strong></span>
        <span>Free Expiry: <strong class="text-slate-900">${escapeHtml(r.freeExpiryDate || '—')}</strong></span>
        <span>Overdue: <strong class="${r.actualOverdueDays > 0 ? 'text-rose-700' : 'text-emerald-700'}">${r.actualOverdueDays}d ($${r.actualCostUsd.toFixed(2)})</strong></span>
        ${r.depositUsd > 0 ? `<span>Deposit: <strong>$${r.depositUsd.toFixed(2)}</strong></span>` : ''}
      </div>
      <span class="px-2.5 py-0.5 rounded-full border font-bold ${badgeCls}">${escapeHtml(r.message)}</span>
    </div>
  `;
}

async function saveShipmentDetails() {
  const jobId = document.getElementById('shipmentJobRefSelect')?.value;
  if (!jobId) {
    alert('⚠️ Please select a File Ref No. first.');
    document.getElementById('shipmentRefSearchInput')?.focus();
    return;
  }

  const blNumber = (document.getElementById('njBl')?.value || '').trim();
  const containerNumber = (document.getElementById('njContainer')?.value || '').trim();
  const permitNo = (document.getElementById('njPermitNo')?.value || '').trim();

  let mark = document.getElementById('njMark')?.value || 'CY/TO CY';
  if (mark === 'Other') mark = (document.getElementById('njMarkOther')?.value || '').trim() || 'Custom Mark';

  let shippingLine = document.getElementById('njShippingLine')?.value || 'CMA CGM';
  if (shippingLine === 'Other') shippingLine = (document.getElementById('njShippingLineOther')?.value || '').trim() || 'Other Shipping Line';

  let deliveryTerms = document.getElementById('njDeliveryTerms')?.value || 'FOB';
  if (deliveryTerms === 'Other') deliveryTerms = (document.getElementById('njDeliveryTermsOther')?.value || '').trim() || 'Custom Terms';

  const exporterName = (document.getElementById('njExporter')?.value || '').trim();
  const exchangeRate = document.getElementById('njExchangeRate')?.value || '';
  const cargoDescription = (document.getElementById('njCargoDesc')?.value || '').trim();
  const packageQty = document.getElementById('njPkgQty')?.value || '';
  const grossWeightKg = document.getElementById('njGrossWeight')?.value || '';
  const cbm = document.getElementById('njCbm')?.value || '';
  const containerOpeningNo = (document.getElementById('njContainerOpeningNo')?.value || '').trim();
  const containerType = document.getElementById('njContainerType')?.value || "1*20' GP";
  const sealNumber = (document.getElementById('njSeal')?.value || '').trim();
  const arrivalDate = document.getElementById('njArrivalDate')?.value || '';
  const predictedReturnDate = document.getElementById('njTillDate')?.value || '';
  const actualReturnDate = document.getElementById('njActualReturnDate')?.value || '';
  const demurrageDepositUsd = Number(document.getElementById('njDemurrageDepositUsd')?.value) || 0;
  const freeDaysRemaining = document.getElementById('njFreeDays')?.value || '10';
  const vesselName = (document.getElementById('njVessel')?.value || '').trim();
  const voyageNumber = (document.getElementById('njVoyage')?.value || '').trim();
  const transportDoct = (document.getElementById('njTransportDoct')?.value || '').trim();

  const containers = [];
  if (containerNumber) {
    containers.push({
      containerNumber,
      containerType,
      sealNumber,
      arrivalDate: arrivalDate || null,
      freeDays: Number(freeDaysRemaining) || 14
    });
  }
  document.querySelectorAll('#njExtraContainersList .nj-extra-ctr-row').forEach(row => {
    const num = (row.querySelector('.nj-ctr-num')?.value || '').trim();
    if (num) {
      containers.push({
        containerNumber: num,
        containerType: row.querySelector('.nj-ctr-type')?.value || '20GP',
        sealNumber: (row.querySelector('.nj-ctr-seal')?.value || '').trim(),
        arrivalDate: arrivalDate || null,
        freeDays: Number(freeDaysRemaining) || 14
      });
    }
  });

  try {
    const res = await fetch(`/api/jobs/${jobId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        blNumber: blNumber || 'PENDING',
        permitNo,
        mark,
        shippingLine,
        deliveryTerms,
        exporterName,
        exchangeRate: exchangeRate ? Number(exchangeRate) : null,
        cargoDescription,
        packageQty: Number(packageQty) || 0,
        grossWeightKg: Number(grossWeightKg) || 0,
        cbm: Number(cbm) || 0,
        containerOpeningNo,
        containerNumber: containerNumber || (containers[0]?.containerNumber || 'PENDING'),
        containerType,
        sealNumber,
        containers,
        arrivalDate: arrivalDate || null,
        predictedReturnDate: predictedReturnDate || null,
        actualReturnDate: actualReturnDate || null,
        returnDate: actualReturnDate || predictedReturnDate || null,
        tillDate: predictedReturnDate || null,
        demurrageDepositUsd,
        freeDaysRemaining: Number(freeDaysRemaining) || 10,
        vesselName,
        voyageNumber,
        transportDoct
      })
    });
    if (res.ok) {
      alert('✅ Shipment, Cargo & Container Details saved to File Ref No.!');
      await loadShipmentView(jobId);
      await loadDashboardData();
      if (activeCockpitJob && activeCockpitJob.id === jobId) {
        await loadJobCockpit(jobId);
      }
    } else {
      const err = await res.json();
      alert(`Error: ${err.error || 'Failed to save shipment details'}`);
    }
  } catch (err) {
    console.error('Error saving shipment details:', err);
    alert('Network error while saving shipment details.');
  }
}

let customRowsCaseA = [];
let nifanLineItems = [];
let nifanCustomRows = [];
let lastDjDemurrageSummary = null;
let activeDjSheetTab = 'alpha';

function switchDjSheetTab(tab) {
  activeDjSheetTab = ['alpha', 'nifan', 'all'].includes(tab) ? tab : 'alpha';
  ['alpha', 'nifan', 'all'].forEach(t => {
    const btn = document.getElementById(`djTabBtn-${t}`);
    const badge = document.getElementById(`djTabCount-${t}`);
    if (btn) {
      btn.className = t === activeDjSheetTab
        ? 'px-4 py-2 font-bold border-b-2 border-[#0284c7] text-[#0284c7] cursor-pointer inline-flex items-center gap-1.5'
        : 'px-4 py-2 font-semibold border-b-2 border-transparent text-slate-500 hover:text-slate-800 cursor-pointer inline-flex items-center gap-1.5';
    }
    if (badge) {
      badge.className = t === activeDjSheetTab
        ? 'px-1.5 py-0.5 rounded-full bg-sky-100 text-[#0284c7] text-[10px] font-bold'
        : 'px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold';
    }
  });
  renderDjSheetTable();
}

function buildDemSummaryForJob(job) {
  const dj = job.djCosts || {};
  if (dj.demurrageSummary) return dj.demurrageSummary;
  if (typeof window.calculateDemurrage === 'function' && job.arrivalDate) {
    return window.calculateDemurrage({
      shippingLine: job.shippingLine || 'MAERSK',
      containerType: job.containerType || "1*20' GP",
      containerCount: Math.max(1, Number(job.containersCount) || (Array.isArray(job.containers) ? job.containers.length : 1)),
      arrivalDate: job.arrivalDate,
      freeDays: job.freeDaysRemaining ?? 10,
      actualReturnDate: job.actualReturnDate || '',
      depositUsd: Number(job.demurrageDepositUsd) || 0,
      tier1Rate: job.demurrageTier1Rate ?? dj.demurrageTier1Rate ?? '',
      tier2Rate: job.demurrageTier2Rate ?? dj.demurrageTier2Rate ?? ''
    });
  }
  return null;
}

function formatDemDiffHtml(demSummary) {
  if (!demSummary || !(demSummary.actualOverdueDays > 0 || demSummary.differenceUsd !== 0)) {
    return '<span class="text-slate-400">—</span>';
  }
  if (demSummary.status === 'REFUND_DUE') {
    return `<div class="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded whitespace-nowrap">REFUND $${Math.abs(Number(demSummary.differenceUsd || 0)).toFixed(2)}</div><div class="text-[9px] text-slate-500 mt-0.5">${demSummary.actualOverdueDays || 0}d overdue</div>`;
  }
  if (demSummary.status === 'EXTRA_PAYABLE') {
    return `<div class="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded whitespace-nowrap">EXTRA $${Math.abs(Number(demSummary.differenceUsd || 0)).toFixed(2)}</div><div class="text-[9px] text-slate-500 mt-0.5">${demSummary.actualOverdueDays || 0}d overdue</div>`;
  }
  return `<div class="text-[10px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded whitespace-nowrap">SETTLED</div><div class="text-[9px] text-slate-500 mt-0.5">${demSummary.actualOverdueDays || 0}d overdue</div>`;
}

function printNifanInvoiceForJob(jobId) {
  const job = cachedDjJobs.find(j => j.id === jobId) || currentJobs.find(j => j.id === jobId) || activeCockpitJob;
  if (!job) return;
  const dj = job.djCosts || {};
  const ni = dj.nifanInvoice || {};
  const items = Array.isArray(ni.items) && ni.items.length > 0
    ? ni.items
    : [
        { num: 1, description: 'Delivery order', reference: job.blNumber || '', amountUsd: dj.service || 0, group: 1 },
        { num: 2, description: 'Container demurrage charge', reference: '', amountUsd: dj.demurrage || 0, group: 1 },
        { num: 3, description: 'Correction Fee', reference: '', amountUsd: dj.correction || 0, group: 1 },
        { num: 4, description: 'Port Dues Charges', reference: '', amountUsd: dj.portCharges || 0, group: 1 },
        { num: 5, description: 'Documentation charge', reference: '', amountUsd: dj.doct || 0, group: 1 },
        { num: 6, description: 'Gate pass Djibouti custom', reference: '', amountUsd: dj.custom || 0, group: 1 },
        { num: 7, description: 'Transfer charge', reference: '', amountUsd: dj.transferCharge || 0, group: 1 },
        { num: 8, description: 'Transit service charge & Commission', reference: 'Agency Fee', amountUsd: dj.agentFee || 0, group: 2 }
      ];
  const customValid = (Array.isArray(dj.customItems) ? dj.customItems : []).filter(r => r.label || Number(r.amountUsd) > 0);
  const g1 = items.filter(it => Number(it.group) === 1);
  const g2 = items.filter(it => Number(it.group) !== 1);
  const sub1 = g1.reduce((s, it) => s + (Number(it.amountUsd) || 0), 0);
  const sub2 = g2.reduce((s, it) => s + (Number(it.amountUsd) || 0), 0);
  const customSum = customValid.reduce((s, r) => s + (Number(r.amountUsd) || 0), 0);
  const totalUsd = Number((sub1 + sub2 + customSum).toFixed(2));
  const djfRate = Number(ni.djfRate) || 175;
  const words = typeof window.numberToWordsUsd === 'function' ? window.numberToWordsUsd(totalUsd) : `${totalUsd.toFixed(2)} USD`;
  const fmt = (v) => Number(v || 0) === 0 ? '-' : Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const consignee = ni.consignee || job.consignee?.name || '—';
  const ref = ni.reference || job.fileRefNumber || '—';
  const desc = ni.description || job.cargoDescription || '—';
  const bl = ni.blNumber || job.blNumber || '—';
  const opNo = ni.operationNo || '—';
  const ctr = ni.containerNo || job.containerNumber || '—';
  const forwarder = ni.freightForwarder || '—';
  const shipper = ni.shipper || '—';
  const invNo = ni.invoiceNo || '—';
  const invDate = ni.invoiceDate || new Date().toISOString().split('T')[0];
  const decEth = ni.declarationNoEth || job.declaration?.decNumber || '—';
  const status = ni.status || 'OPEN';
  const remarks = ni.remarks || '';
  const accountRaw = ni.accountNo ? `${ni.accountNo}${ni.bankName ? ' • ' + ni.bankName : ''}` : '—';

  const win = window.open('', '_blank', 'width=860,height=950');
  if (!win) {
    alert('Please allow popups to print the NIFAN Invoice.');
    return;
  }
  win.document.write(`<!DOCTYPE html>
  <html>
  <head>
    <title>NIFAN Invoice - ${escapeHtml(invNo)}</title>
    <style>
      body { font-family: 'Times New Roman', Georgia, serif; color: #000; margin: 24px 32px; font-size: 13px; }
      .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 10px; }
      .logo-box { display: flex; flex-direction: column; align-items: center; }
      .nt-badge { font-family: Arial, sans-serif; font-size: 38px; font-weight: 900; letter-spacing: -2px; line-height: 1; }
      .nt-sub { font-family: Arial, sans-serif; font-size: 10px; font-weight: 700; letter-spacing: 1px; margin-top: 2px; }
      .co-info { text-align: left; flex: 1; padding-left: 24px; }
      .co-title { font-family: Arial, sans-serif; font-size: 20px; font-weight: 700; letter-spacing: 0.5px; }
      .co-contact { font-family: Arial, sans-serif; font-size: 11px; margin-top: 4px; color: #222; }
      .inv-title { text-align: center; font-size: 16px; font-weight: 700; letter-spacing: 1px; margin: 8px 0 10px; }
      .meta-wrap { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-bottom: 8px; }
      table { width: 100%; border-collapse: collapse; }
      .meta td { border: 1px solid #000; padding: 4px 7px; font-size: 12px; vertical-align: top; }
      .meta td.lbl { font-weight: 700; width: 38%; background: #fafafa; }
      .remarks-tbl td { border: 1px solid #000; padding: 5px 8px; font-size: 12px; margin-top: 6px; }
      .items { margin-top: 8px; }
      .items th, .items td { border: 1px solid #000; padding: 5px 8px; font-size: 12px; }
      .items th { background: #f2f2f2; text-align: center; font-family: Arial, sans-serif; font-weight: 700; }
      .num { text-align: right; font-family: 'Courier New', monospace; font-weight: 600; white-space: nowrap; }
      .sub-row td { font-weight: 700; background: #fafafa; }
      .total-row td { font-weight: 900; font-size: 13px; background: #f3f3f3; }
      .words-box { border: 1px solid #000; padding: 7px 10px; margin-top: 12px; font-size: 12px; font-weight: 700; text-transform: uppercase; }
      .acc-line { margin-top: 6px; font-size: 12px; font-weight: 600; }
      .footer-box { border: 1px solid #000; padding: 8px 12px; margin-top: 12px; font-weight: 700; letter-spacing: 0.5px; width: 65%; }
      .print-bar { text-align: right; margin-bottom: 12px; }
      @media print { .print-bar { display: none; } body { margin: 12mm; } }
    </style>
  </head>
  <body>
    <div class="print-bar">
      <button onclick="window.print()" style="padding:8px 18px;font-weight:bold;background:#0f172a;color:#fff;border:none;border-radius:6px;cursor:pointer;">Print NIFAN Invoice</button>
    </div>
    <div class="header">
      <div class="logo-box">
        <div class="nt-badge">NT</div>
        <div class="nt-sub">TRANSIT &amp; TRANSPORT</div>
      </div>
      <div class="co-info">
        <div class="co-title">NIFAN TRANSIT &amp; TRANSPORT</div>
        <div class="co-contact">Mob: +25377814467 &nbsp;&nbsp; email: fktefera@yahoo.com</div>
      </div>
    </div>
    <div class="inv-title">INVOICE</div>
    <div class="meta-wrap">
      <table class="meta">
        <tr><td class="lbl">Consignee</td><td>${escapeHtml(consignee)}</td></tr>
        <tr><td class="lbl">Reference</td><td>${escapeHtml(ref)}</td></tr>
        <tr><td class="lbl">Description</td><td>${escapeHtml(desc)}</td></tr>
        <tr><td class="lbl">B/L</td><td>${escapeHtml(bl)}</td></tr>
        <tr><td class="lbl">Operation.No</td><td>${escapeHtml(opNo)}</td></tr>
        <tr><td class="lbl">Container no.</td><td>${escapeHtml(ctr)}</td></tr>
      </table>
      <table class="meta">
        <tr><td class="lbl">Freight forwarder</td><td>${escapeHtml(forwarder)}</td></tr>
        <tr><td class="lbl">Shipper</td><td>${escapeHtml(shipper)}</td></tr>
        <tr><td class="lbl">Invoice N&deg;</td><td><strong>${escapeHtml(invNo)}</strong></td></tr>
        <tr><td class="lbl">Date</td><td>${escapeHtml(invDate)}</td></tr>
        <tr><td class="lbl">Declaration No ETH</td><td>${escapeHtml(decEth)}</td></tr>
        <tr><td class="lbl">Status</td><td><strong>${escapeHtml(status)}</strong></td></tr>
      </table>
    </div>
    <table class="remarks-tbl">
      <tr>
        <td style="width:18%;font-weight:700;background:#fafafa;">REMARKS</td>
        <td>${escapeHtml(remarks)}</td>
      </tr>
    </table>
    <table class="items">
      <thead>
        <tr>
          <th style="width:6%;">#</th>
          <th style="width:46%;">Description</th>
          <th style="width:26%;">Reference</th>
          <th style="width:22%;">AMOUNT USD</th>
        </tr>
      </thead>
      <tbody>
        ${g1.map(it => `<tr><td style="text-align:center;">${it.num}</td><td>${escapeHtml(it.description)}</td><td>${escapeHtml(it.reference || '')}</td><td class="num">${fmt(it.amountUsd)}</td></tr>`).join('')}
        <tr class="sub-row"><td colspan="3" style="text-align:right;">Sub Total 1</td><td class="num">${sub1.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td></tr>
        ${g2.map(it => `<tr><td style="text-align:center;">${it.num}</td><td>${escapeHtml(it.description)}</td><td>${escapeHtml(it.reference || '')}</td><td class="num">${fmt(it.amountUsd)}</td></tr>`).join('')}
        <tr class="sub-row"><td colspan="3" style="text-align:right;">Sub Total 2</td><td class="num">${sub2.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td></tr>
        ${customValid.map((r, i) => `<tr><td style="text-align:center;">+${i + 1}</td><td>${escapeHtml(r.label || 'Other')}</td><td>${escapeHtml(r.reference || '')}</td><td class="num">${fmt(r.amountUsd)}</td></tr>`).join('')}
        <tr class="total-row">
          <td colspan="3" style="text-align:right;">Total USD ($1 = ${djfRate} Djf)</td>
          <td class="num">${totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
      </tbody>
    </table>
    <div class="words-box">AMOUNT IN WORD: ${escapeHtml(words)}</div>
    <div class="acc-line">Account: ${escapeHtml(accountRaw)}</div>
    <div class="footer-box">THANKS FOR YOUR COLLABORATION</div>
  </body>
  </html>`);
  win.document.close();
}

function renderDjSheetTable() {
  const thead = document.getElementById('djSheetTableHead');
  const tbody = document.getElementById('djSheetTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  const divFilter = document.getElementById('djSheetDivisionFilter')?.value || 'ALL';
  const urgentFilter = document.getElementById('djSheetUrgentFilter')?.value || 'ALL';
  const q = (document.getElementById('djSheetSearch')?.value || '').toLowerCase().trim();

  let baseList = cachedDjJobs;
  if (divFilter !== 'ALL') {
    baseList = baseList.filter(j => (j.division || 'ABM').toUpperCase() === divFilter);
  }
  if (urgentFilter === 'URGENT') {
    baseList = baseList.filter(j => j.daysToTillDate !== null && j.daysToTillDate <= 3 && j.status !== 'Cleared');
  } else if (urgentFilter === 'SAFE') {
    baseList = baseList.filter(j => j.status === 'Cleared' || j.daysToTillDate === null || j.daysToTillDate > 3);
  }
  if (q) {
    baseList = baseList.filter(j =>
      (j.fileRefNumber || '').toLowerCase().includes(q) ||
      (j.consignee?.name || '').toLowerCase().includes(q) ||
      (j.containerNumber || '').toLowerCase().includes(q) ||
      (j.djAgent || '').toLowerCase().includes(q) ||
      (j.djAgentOther || '').toLowerCase().includes(q) ||
      (j.djCosts?.nifanInvoice?.invoiceNo || '').toLowerCase().includes(q)
    );
  }

  const alphaList = baseList.filter(j => String(j.djCosts?.agentType || j.djAgent || 'Alpha').toLowerCase() !== 'nifan');
  const nifanList = baseList.filter(j => String(j.djCosts?.agentType || j.djAgent || 'Alpha').toLowerCase() === 'nifan');

  if (document.getElementById('djTabCount-alpha')) document.getElementById('djTabCount-alpha').textContent = alphaList.length;
  if (document.getElementById('djTabCount-nifan')) document.getElementById('djTabCount-nifan').textContent = nifanList.length;
  if (document.getElementById('djTabCount-all')) document.getElementById('djTabCount-all').textContent = baseList.length;

  const list = activeDjSheetTab === 'nifan'
    ? nifanList
    : activeDjSheetTab === 'all'
      ? baseList
      : alphaList;

  // Update Top 4 KPI Cards for active tab
  const totalUsdAll = list.reduce((s, j) => s + (Number(j.djCosts?.totalUsd) || 0), 0);
  const totalEtbAll = list.reduce((s, j) => s + (Number(j.djCosts?.totalEtb) || 0), 0);
  const urgentCount = list.filter(j => j.daysToTillDate !== null && j.daysToTillDate <= 3 && j.status !== 'Cleared').length;
  if (document.getElementById('djKpiFiles')) document.getElementById('djKpiFiles').textContent = list.length;
  if (document.getElementById('djKpiTotalUsd')) document.getElementById('djKpiTotalUsd').textContent = `$${totalUsdAll.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (document.getElementById('djKpiTotalEtb')) document.getElementById('djKpiTotalEtb').textContent = `${totalEtbAll.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
  if (document.getElementById('djKpiUrgent')) document.getElementById('djKpiUrgent').textContent = urgentCount;

  // Render table header per active tab
  if (thead) {
    if (activeDjSheetTab === 'nifan') {
      thead.innerHTML = `<tr>
        <th>REF &amp; INV N&deg;</th>
        <th>CONSIGNEE / B/L</th>
        <th>CONTAINER &amp; TYPE</th>
        <th>ARRIVAL / RETURN</th>
        <th>DEMURRAGE DIFF</th>
        <th class="text-right">DELIVERY ORD ($)</th>
        <th class="text-right">DEMURRAGE ($)</th>
        <th class="text-right">CORRECTION ($)</th>
        <th class="text-right">PORT DUES ($)</th>
        <th class="text-right">DOC/GATE/TRANS ($)</th>
        <th class="text-right bg-slate-50 font-bold">SUB TOTAL 1 ($)</th>
        <th class="text-right">TRANSIT SVC ($)</th>
        <th class="text-right">OTHER ($)</th>
        <th class="text-right bg-indigo-50 font-bold">TOTAL USD</th>
        <th class="text-right bg-amber-50 font-bold">TOTAL ETB</th>
        <th class="text-center">STATUS</th>
        <th class="text-center">ACTIONS</th>
      </tr>`;
    } else if (activeDjSheetTab === 'all') {
      thead.innerHTML = `<tr>
        <th>REF / AGENT</th>
        <th>CONSIGNEE</th>
        <th>CONTAINER &amp; TYPE</th>
        <th>ARRIVAL DATE</th>
        <th>RETURN DATE</th>
        <th>DEMURRAGE DIFF</th>
        <th class="text-right">DEMURRAGE ($)</th>
        <th class="text-right">OTHER ($)</th>
        <th class="text-right bg-indigo-50 font-bold">TOTAL USD</th>
        <th class="text-right">RATE</th>
        <th class="text-right bg-amber-50 font-bold">TOTAL ETB</th>
        <th class="text-center">ACTIONS</th>
      </tr>`;
    } else {
      thead.innerHTML = `<tr>
        <th>REF / AGENT</th>
        <th>CONSIGNEE</th>
        <th>CONTAINER(S) &amp; TYPE</th>
        <th>ARRIVAL DATE</th>
        <th>RETURN DATE</th>
        <th>DEMURRAGE DIFF</th>
        <th class="text-right">DECL ($)</th>
        <th class="text-right">DEMURRAGE ($)</th>
        <th class="text-right">PORT ($)</th>
        <th class="text-right">SERVICE ($)</th>
        <th class="text-right">AGENT ($)</th>
        <th class="text-right">ECTN/SEAL ($)</th>
        <th class="text-right">TRANSFER/LAB ($)</th>
        <th class="text-right">OTHER (SPECIFY) ($)</th>
        <th class="text-right bg-indigo-50 font-bold">TOTAL USD</th>
        <th class="text-right">RATE</th>
        <th class="text-right bg-amber-50 font-bold">TOTAL ETB</th>
        <th class="text-center">ACTIONS</th>
      </tr>`;
    }
  }

  const colSpan = activeDjSheetTab === 'nifan' ? 17 : activeDjSheetTab === 'all' ? 12 : 18;
  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="${colSpan}" class="text-center py-8 text-slate-400 italic">No ${activeDjSheetTab === 'nifan' ? 'NIFAN' : activeDjSheetTab === 'alpha' ? 'Alpha / Standard' : 'Djibouti'} shipments match your filter.</td></tr>`;
    return;
  }

  list.forEach(job => {
    const dj = job.djCosts || {};
    const divLabel = job.division || 'ABM';
    const rawAgent = dj.agentType || job.djAgent || 'Alpha';
    const isNifan = String(rawAgent).toLowerCase() === 'nifan';
    const agentLabel = (rawAgent === 'Other' && job.djAgentOther) ? job.djAgentOther : rawAgent;
    const agentBadgeCls = isNifan
      ? 'bg-sky-100 text-sky-800 border-sky-200'
      : String(rawAgent).toLowerCase() === 'multimodal'
        ? 'bg-indigo-100 text-indigo-800 border-indigo-200'
        : String(rawAgent).toLowerCase() === 'other'
          ? 'bg-slate-100 text-slate-700 border-slate-300'
          : 'bg-sky-50 text-sky-700 border-sky-200';

    const customItems = Array.isArray(dj.customItems) ? dj.customItems : [];
    const customTotal = customItems.length > 0
      ? customItems.reduce((s, r) => s + (Number(r.amountUsd) || 0), 0)
      : (Number(dj.customTotalUsd) || 0);
    const customTooltip = customItems.map(r => `${r.label || 'Other'}: $${Number(r.amountUsd || 0).toFixed(2)}`).join(' | ');

    const retDate = job.actualReturnDate || job.returnDate || job.tillDate || '';
    const freeExpDate = job.tillDate || job.predictedReturnDate || '';
    const isUrgent = job.daysToTillDate !== null && job.daysToTillDate <= 3 && jStatusNotCleared(job);
    const retClass = isUrgent
      ? 'text-rose-700 font-black bg-rose-50 px-2 py-0.5 rounded border border-rose-200'
      : 'text-slate-700 font-semibold';

    const demSummary = buildDemSummaryForJob(job);
    const diffHtml = formatDemDiffHtml(demSummary);

    const tr = document.createElement('tr');
    tr.className = 'border-b border-slate-100 hover:bg-slate-50';

    if (activeDjSheetTab === 'nifan') {
      const ni = dj.nifanInvoice || {};
      const items = Array.isArray(ni.items) ? ni.items : [];
      const itemVal = (num, fallback = 0) => {
        const found = items.find(it => Number(it.num) === num);
        return found ? (Number(found.amountUsd) || 0) : (Number(fallback) || 0);
      };
      const doFee = itemVal(1, dj.service);
      const demFee = itemVal(2, dj.demurrage);
      const corrFee = itemVal(3, dj.correction);
      const portDues = itemVal(4, dj.portCharges);
      const docFee = itemVal(5, dj.doct);
      const gateFee = itemVal(6, dj.custom);
      const transFee = itemVal(7, dj.transferCharge);
      const docGateTrans = docFee + gateFee + transFee;
      const sub1 = Number(ni.subTotal1 ?? (doFee + demFee + corrFee + portDues + docGateTrans));
      const sub2 = Number(ni.subTotal2 ?? itemVal(8, dj.agentFee));
      const totalUsd = Number(dj.totalUsd ?? (sub1 + sub2 + customTotal));
      const djfRate = Number(ni.djfRate) || 175;
      const totalDjf = totalUsd * djfRate;
      const statusVal = String(ni.status || 'OPEN').toUpperCase();
      const statusCls = statusVal === 'PAID'
        ? 'bg-emerald-100 text-emerald-800'
        : statusVal === 'CLOSED'
          ? 'bg-slate-200 text-slate-700'
          : 'bg-sky-100 text-sky-800';

      tr.innerHTML = `
        <td>
          <div class="font-extrabold text-sky-800 cursor-pointer hover:underline" onclick="loadJobCockpit('${job.id}')">${escapeHtml(job.fileRefNumber)}</div>
          <div class="text-[10px] font-mono text-slate-600 mt-0.5">${escapeHtml(ni.invoiceNo || 'No Inv #')}${ni.operationNo ? ` · ${escapeHtml(ni.operationNo)}` : ''}</div>
        </td>
        <td>
          <div class="font-bold text-slate-900">${escapeHtml(ni.consignee || job.consignee?.name || 'N/A')}</div>
          <div class="text-[10px] font-mono text-slate-500">B/L: ${escapeHtml(ni.blNumber || job.blNumber || '—')}</div>
        </td>
        <td class="font-mono">
          <div>${escapeHtml(ni.containerNo || job.containerNumber || '—')}${job.containersCount > 1 ? ` <span class="text-[10px] bg-sky-100 text-sky-800 px-1 rounded">${job.containersCount}×</span>` : ''}</div>
          <div class="text-[10px] font-sans font-semibold text-slate-500">${escapeHtml(job.containerType || "1*20' GP")}</div>
        </td>
        <td class="whitespace-nowrap">
          <div class="text-slate-600">${escapeHtml(job.arrivalDate || '—')}</div>
          <div class="text-[10px] ${isUrgent ? 'text-rose-700 font-bold' : 'text-slate-500'}">Ret: ${escapeHtml(retDate || ((job.freeDaysRemaining ?? 10) + 'd free'))}</div>
          ${job.actualReturnDate && freeExpDate ? `<div class="text-[9px] text-slate-400">Free Exp: ${escapeHtml(freeExpDate)}</div>` : ''}
        </td>
        <td>${diffHtml}</td>
        <td class="text-right tabular-nums">${doFee.toFixed(2)}</td>
        <td class="text-right tabular-nums text-rose-700 font-semibold">${demFee.toFixed(2)}</td>
        <td class="text-right tabular-nums">${corrFee.toFixed(2)}</td>
        <td class="text-right tabular-nums">${portDues.toFixed(2)}</td>
        <td class="text-right tabular-nums" title="Doc: $${docFee.toFixed(2)} | Gate Pass: $${gateFee.toFixed(2)} | Transfer: $${transFee.toFixed(2)}">${docGateTrans.toFixed(2)}</td>
        <td class="text-right tabular-nums font-bold bg-slate-50 text-slate-900">$${sub1.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
        <td class="text-right tabular-nums font-semibold">${sub2.toFixed(2)}</td>
        <td class="text-right tabular-nums" title="${escapeHtml(customTooltip)}">
          <div class="font-semibold text-slate-700">${customTotal > 0 ? '$' + customTotal.toFixed(2) : '0'}</div>
          ${customItems.length > 0 ? `<div class="text-[9px] text-slate-500 truncate max-w-[100px] ml-auto">${escapeHtml(customItems[0].label || 'Other')}${customItems.length > 1 ? ` +${customItems.length - 1}` : ''}</div>` : ''}
        </td>
        <td class="text-right tabular-nums bg-indigo-50/70">
          <div class="font-black text-indigo-900">$${totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
          <div class="text-[9px] text-slate-500">${totalDjf.toLocaleString('en-US', { maximumFractionDigits: 0 })} DJF</div>
        </td>
        <td class="text-right tabular-nums font-black bg-amber-50/70 text-amber-900">${(Number(dj.totalEtb) || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} ETB</td>
        <td class="text-center"><span class="text-[10px] font-bold px-2 py-0.5 rounded ${statusCls}">${escapeHtml(statusVal)}</span></td>
        <td class="text-center">
          <div class="inline-flex items-center gap-1">
            <button onclick="openDjCostsModal('${job.id}')" class="bg-[#0284c7] hover:bg-[#0369a1] text-white text-[11px] font-bold px-2.5 py-1 rounded shadow-xs cursor-pointer whitespace-nowrap">Edit</button>
            <button onclick="printNifanInvoiceForJob('${job.id}')" class="border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold px-2 py-1 rounded cursor-pointer" title="Print NIFAN Invoice">Print</button>
            <button onclick="jumpToShipmentForJob('${job.id}')" class="border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold px-2 py-1 rounded cursor-pointer" title="Edit Shipment & Cargo Details">Shipment</button>
          </div>
        </td>
      `;
    } else if (activeDjSheetTab === 'all') {
      tr.innerHTML = `
        <td>
          <div class="font-extrabold text-sky-800 cursor-pointer hover:underline" onclick="loadJobCockpit('${job.id}')">${escapeHtml(job.fileRefNumber)}</div>
          <div class="flex items-center gap-1 mt-0.5 flex-wrap">
            <span class="text-[9px] font-bold px-1.5 py-0.5 rounded ${divLabel === 'HALAL' ? 'bg-purple-100 text-purple-800' : 'bg-slate-100 text-slate-700'}">${escapeHtml(divLabel)}</span>
            <span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded border ${agentBadgeCls}">${escapeHtml(String(agentLabel).toUpperCase())}</span>
          </div>
        </td>
        <td><div class="font-bold text-slate-900">${escapeHtml(job.consignee?.name || 'N/A')}</div></td>
        <td class="font-mono">
          <div>${escapeHtml(job.containerNumber || '—')}${job.containersCount > 1 ? ` <span class="text-[10px] bg-sky-100 text-sky-800 px-1 rounded">${job.containersCount}×</span>` : ''}</div>
          <div class="text-[10px] font-sans font-semibold text-slate-500">${escapeHtml(job.containerType || "1*20' GP")}</div>
        </td>
        <td class="text-slate-600 whitespace-nowrap">${escapeHtml(job.arrivalDate || '—')}</td>
        <td class="whitespace-nowrap">
          <span class="${retClass}">${escapeHtml(retDate || ((job.freeDaysRemaining ?? 10) + 'd free'))}</span>
          ${job.actualReturnDate && freeExpDate ? `<div class="text-[9px] text-slate-400 mt-0.5">Free Exp: ${escapeHtml(freeExpDate)}</div>` : ''}
        </td>
        <td>${diffHtml}</td>
        <td class="text-right tabular-nums text-rose-700 font-semibold">${(Number(dj.demurrage) || 0).toFixed(2)}</td>
        <td class="text-right tabular-nums" title="${escapeHtml(customTooltip)}">
          <div class="font-semibold text-slate-700">${customTotal > 0 ? '$' + customTotal.toFixed(2) : '0'}</div>
        </td>
        <td class="text-right tabular-nums font-black bg-indigo-50/70 text-indigo-900">$${(Number(dj.totalUsd) || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
        <td class="text-right tabular-nums">${Number(dj.exchangeRate || job.exchangeRate || 161.81).toFixed(2)}</td>
        <td class="text-right tabular-nums font-black bg-amber-50/70 text-amber-900">${(Number(dj.totalEtb) || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} ETB</td>
        <td class="text-center">
          <div class="inline-flex items-center gap-1">
            <button onclick="openDjCostsModal('${job.id}')" class="bg-[#0284c7] hover:bg-[#0369a1] text-white text-[11px] font-bold px-2.5 py-1 rounded shadow-xs cursor-pointer whitespace-nowrap">Edit</button>
            ${isNifan ? `<button onclick="printNifanInvoiceForJob('${job.id}')" class="border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold px-2 py-1 rounded cursor-pointer">Print</button>` : ''}
            <button onclick="jumpToShipmentForJob('${job.id}')" class="border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold px-2 py-1 rounded cursor-pointer" title="Edit Shipment & Cargo Details">Shipment</button>
          </div>
        </td>
      `;
    } else {
      const ectnSeal = (Number(dj.ectn) || 0) + (Number(dj.seal) || 0) + (Number(dj.capitainerie) || 0) + (Number(dj.custom) || 0) + (Number(dj.correction) || 0);
      const transLab = (Number(dj.transferCharge) || 0) + (Number(dj.labour) || 0) + (Number(dj.offloading) || 0);
      tr.innerHTML = `
        <td>
          <div class="font-extrabold text-sky-800 cursor-pointer hover:underline" onclick="loadJobCockpit('${job.id}')">${escapeHtml(job.fileRefNumber)}</div>
          <div class="flex items-center gap-1 mt-0.5 flex-wrap">
            <span class="text-[9px] font-bold px-1.5 py-0.5 rounded ${divLabel === 'HALAL' ? 'bg-purple-100 text-purple-800' : 'bg-slate-100 text-slate-700'}">${escapeHtml(divLabel)}</span>
            <span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded border ${agentBadgeCls}">${escapeHtml(String(agentLabel).toUpperCase())}</span>
          </div>
        </td>
        <td><div class="font-bold text-slate-900">${escapeHtml(job.consignee?.name || 'N/A')}</div></td>
        <td class="font-mono">
          <div>${escapeHtml(job.containerNumber || '—')}${job.containersCount > 1 ? ` <span class="text-[10px] bg-sky-100 text-sky-800 px-1 rounded">${job.containersCount}×</span>` : ''}</div>
          <div class="text-[10px] font-sans font-semibold text-slate-500">${escapeHtml(job.containerType || "1*20' GP")}</div>
        </td>
        <td class="text-slate-600 whitespace-nowrap">${escapeHtml(job.arrivalDate || '—')}</td>
        <td class="whitespace-nowrap">
          <span class="${retClass}">${escapeHtml(retDate || ((job.freeDaysRemaining ?? 10) + 'd free'))}</span>
          ${job.actualReturnDate && freeExpDate ? `<div class="text-[9px] text-slate-400 mt-0.5">Free Exp: ${escapeHtml(freeExpDate)}</div>` : ''}
        </td>
        <td>${diffHtml}</td>
        <td class="text-right tabular-nums">${(Number(dj.declaration) || 0).toFixed(0)}</td>
        <td class="text-right tabular-nums text-rose-700 font-semibold">${(Number(dj.demurrage) || 0).toFixed(0)}</td>
        <td class="text-right tabular-nums">${(Number(dj.portCharges) || 0).toFixed(0)}</td>
        <td class="text-right tabular-nums">${(Number(dj.service) || 0).toFixed(0)}</td>
        <td class="text-right tabular-nums">${(Number(dj.agentFee) || 0).toFixed(0)}</td>
        <td class="text-right tabular-nums">${ectnSeal.toFixed(0)}</td>
        <td class="text-right tabular-nums">${transLab.toFixed(0)}</td>
        <td class="text-right tabular-nums" title="${escapeHtml(customTooltip)}">
          <div class="font-semibold text-slate-700">${customTotal > 0 ? '$' + customTotal.toFixed(2) : '0'}</div>
          ${customItems.length > 0 ? `<div class="text-[9px] text-slate-500 truncate max-w-[110px] ml-auto">${escapeHtml(customItems[0].label || 'Other')}${customItems.length > 1 ? ` +${customItems.length - 1}` : ''}</div>` : ''}
        </td>
        <td class="text-right tabular-nums font-black bg-indigo-50/70 text-indigo-900">$${(Number(dj.totalUsd) || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
        <td class="text-right tabular-nums">${Number(dj.exchangeRate || job.exchangeRate || 161.81).toFixed(2)}</td>
        <td class="text-right tabular-nums font-black bg-amber-50/70 text-amber-900">${(Number(dj.totalEtb) || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} ETB</td>
        <td class="text-center">
          <div class="inline-flex items-center gap-1">
            <button onclick="openDjCostsModal('${job.id}')" class="bg-[#0284c7] hover:bg-[#0369a1] text-white text-[11px] font-bold px-2.5 py-1 rounded shadow-xs cursor-pointer whitespace-nowrap">Edit</button>
            <button onclick="jumpToShipmentForJob('${job.id}')" class="border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold px-2 py-1 rounded cursor-pointer" title="Edit Shipment & Cargo Details">Shipment</button>
          </div>
        </td>
      `;
    }

    tbody.appendChild(tr);
  });

  refreshIcons();
}

function jStatusNotCleared(job) {
  return (job?.status || '') !== 'Cleared';
}

function recalcActiveDjModal() {
  const agentVal = document.getElementById('djModalAgentSelect')?.value || 'Alpha';
  if (String(agentVal).toLowerCase() === 'nifan') {
    recalcNifanInvoice();
  } else {
    recalcDjModalTotals();
  }
}

function syncDjReturnDateToCalc() {
  recalcDjModalDemurrage();
}

function onDjModalAgentChange(agentVal) {
  const isNifan = String(agentVal || '').toLowerCase() === 'nifan';
  const caseA = document.getElementById('djModalCaseA');
  const caseB = document.getElementById('djModalCaseB');
  const printBtn = document.getElementById('djModalPrintNifanBtn');
  const titleEl = document.getElementById('djModalTitle');

  if (caseA) caseA.classList.toggle('hidden', isNifan);
  if (caseB) caseB.classList.toggle('hidden', !isNifan);
  if (printBtn) printBtn.classList.toggle('hidden', !isNifan);
  if (titleEl) {
    titleEl.textContent = isNifan
      ? 'Djibouti Cost Sheet — Nifan'
      : `Djibouti Cost Sheet — ${agentVal || 'Alpha'}`;
  }

  if (isNifan) {
    renderNifanInvoiceItems();
    renderNifanCustomRows();
    recalcNifanInvoice();
  } else {
    renderCustomRowsCaseA();
    recalcDjModalTotals();
  }
}

function addDjCustomRowCaseA() {
  customRowsCaseA.push({ label: '', reference: '', amountUsd: 0 });
  renderCustomRowsCaseA();
  recalcDjModalTotals();
}

function removeDjCustomRowCaseA(idx) {
  customRowsCaseA.splice(idx, 1);
  renderCustomRowsCaseA();
  recalcDjModalTotals();
}

function updateDjCustomRowCaseA(idx, field, val) {
  if (!customRowsCaseA[idx]) return;
  customRowsCaseA[idx][field] = field === 'amountUsd' ? (Number(val) || 0) : val;
  recalcDjModalTotals();
}

function renderCustomRowsCaseA() {
  const container = document.getElementById('djCustomRowsContainerCaseA');
  if (!container) return;
  if (!customRowsCaseA.length) {
    container.innerHTML = `<div class="text-[11px] text-slate-400 italic py-1">No extra custom costs added. Click "+ Add Other Cost (Specify)" to add more charges.</div>`;
    return;
  }
  container.innerHTML = customRowsCaseA.map((row, idx) => `
    <div class="grid grid-cols-12 gap-2 items-center bg-slate-50 border border-slate-200 rounded-lg p-2">
      <input type="text" placeholder="Cost Name / Description (e.g. Gate Scan)" value="${escapeHtml(row.label || '')}" oninput="updateDjCustomRowCaseA(${idx}, 'label', this.value)" class="col-span-5 border border-slate-300 rounded px-2 py-1 text-xs bg-white font-semibold">
      <input type="text" placeholder="Ref / Note" value="${escapeHtml(row.reference || '')}" oninput="updateDjCustomRowCaseA(${idx}, 'reference', this.value)" class="col-span-3 border border-slate-300 rounded px-2 py-1 text-xs bg-white font-mono">
      <input type="number" step="0.01" placeholder="0.00" value="${row.amountUsd || ''}" oninput="updateDjCustomRowCaseA(${idx}, 'amountUsd', this.value)" class="col-span-3 border border-slate-300 rounded px-2 py-1 text-xs bg-white font-mono font-bold text-right">
      <button type="button" onclick="removeDjCustomRowCaseA(${idx})" class="col-span-1 text-rose-600 hover:bg-rose-50 rounded py-1 font-black text-center cursor-pointer" title="Remove">✕</button>
    </div>
  `).join('');
}

function renderNifanInvoiceItems() {
  const tbody = document.getElementById('nifanInvoiceTableBody');
  if (!tbody) return;
  tbody.innerHTML = nifanLineItems.map((it, idx) => `
    <tr class="${Number(it.group) === 2 ? 'bg-slate-50/70' : 'bg-white'}">
      <td class="p-2 font-mono font-bold text-slate-500 text-center">${it.num || idx + 1}</td>
      <td class="p-2">
        <input type="text" value="${escapeHtml(it.description || '')}" oninput="updateNifanLineItem(${idx}, 'description', this.value)" class="w-full border border-slate-300 rounded px-2 py-1 text-slate-800 bg-white">
      </td>
      <td class="p-2">
        <input type="text" value="${escapeHtml(it.reference || '')}" oninput="updateNifanLineItem(${idx}, 'reference', this.value)" placeholder="Ref..." class="w-full border border-slate-300 rounded px-2 py-1 font-mono text-slate-700 bg-white">
      </td>
      <td class="p-2">
        <input type="number" step="0.01" value="${it.amountUsd !== undefined && it.amountUsd !== null ? it.amountUsd : 0}" oninput="updateNifanLineItem(${idx}, 'amountUsd', this.value)" class="w-full border border-slate-300 rounded px-2 py-1 font-mono font-bold text-right text-slate-900 bg-white">
      </td>
    </tr>
  `).join('');
}

function updateNifanLineItem(idx, field, val) {
  if (!nifanLineItems[idx]) return;
  nifanLineItems[idx][field] = field === 'amountUsd' ? (Number(val) || 0) : val;
  recalcNifanInvoice();
}

function addNifanCustomRow() {
  nifanCustomRows.push({ label: '', reference: '', amountUsd: 0 });
  renderNifanCustomRows();
  recalcNifanInvoice();
}

function removeNifanCustomRow(idx) {
  nifanCustomRows.splice(idx, 1);
  renderNifanCustomRows();
  recalcNifanInvoice();
}

function updateNifanCustomRow(idx, field, val) {
  if (!nifanCustomRows[idx]) return;
  nifanCustomRows[idx][field] = field === 'amountUsd' ? (Number(val) || 0) : val;
  recalcNifanInvoice();
}

function renderNifanCustomRows() {
  const container = document.getElementById('nifanCustomRowsContainer');
  if (!container) return;
  if (!nifanCustomRows.length) {
    container.innerHTML = `<div class="text-[11px] text-slate-400 italic py-1">No extra charges added. Use "+ Add Other (Specify)" for additional fees.</div>`;
    return;
  }
  container.innerHTML = nifanCustomRows.map((row, idx) => `
    <div class="grid grid-cols-12 gap-2 items-center bg-slate-50 border border-slate-200 rounded-lg p-2">
      <input type="text" placeholder="Charge Description..." value="${escapeHtml(row.label || '')}" oninput="updateNifanCustomRow(${idx}, 'label', this.value)" class="col-span-5 border border-slate-300 rounded px-2 py-1 text-xs bg-white font-semibold">
      <input type="text" placeholder="Reference" value="${escapeHtml(row.reference || '')}" oninput="updateNifanCustomRow(${idx}, 'reference', this.value)" class="col-span-3 border border-slate-300 rounded px-2 py-1 text-xs bg-white font-mono">
      <input type="number" step="0.01" placeholder="0.00" value="${row.amountUsd || ''}" oninput="updateNifanCustomRow(${idx}, 'amountUsd', this.value)" class="col-span-3 border border-slate-300 rounded px-2 py-1 text-xs bg-white font-mono font-bold text-right">
      <button type="button" onclick="removeNifanCustomRow(${idx})" class="col-span-1 text-rose-600 hover:bg-rose-50 rounded py-1 font-black text-center cursor-pointer" title="Remove">✕</button>
    </div>
  `).join('');
}

function recalcNifanInvoice() {
  const sub1 = nifanLineItems.filter(it => Number(it.group) === 1).reduce((s, it) => s + (Number(it.amountUsd) || 0), 0);
  const sub2 = nifanLineItems.filter(it => Number(it.group) !== 1).reduce((s, it) => s + (Number(it.amountUsd) || 0), 0);
  const customSum = nifanCustomRows.reduce((s, r) => s + (Number(r.amountUsd) || 0), 0);
  const totalUsd = Number((sub1 + sub2 + customSum).toFixed(2));
  const djfRate = Number(document.getElementById('nifanDjfRate')?.value) || 175;
  const totalDjf = totalUsd * djfRate;

  const rate = Number(document.getElementById('djRateInput')?.value) || 161.8102;
  const trans = Number(document.getElementById('djTransportEtbInput')?.value) || 0;
  const totalEtb = (totalUsd * rate) + trans;

  const fmtUsd = (v) => '$' + Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (document.getElementById('nifanSubTotal1')) document.getElementById('nifanSubTotal1').textContent = fmtUsd(sub1);
  if (document.getElementById('nifanSubTotal2')) document.getElementById('nifanSubTotal2').textContent = fmtUsd(sub2 + customSum);
  if (document.getElementById('nifanTotalUsd')) {
    document.getElementById('nifanTotalUsd').innerHTML = `${fmtUsd(totalUsd)} <span class="block text-[10px] font-semibold text-slate-600">≈ ${totalDjf.toLocaleString('en-US', { maximumFractionDigits: 0 })} DJF ($1=${djfRate} DJF)</span>`;
  }
  if (document.getElementById('nifanAmountInWords')) {
    const words = typeof window.numberToWordsUsd === 'function' ? window.numberToWordsUsd(totalUsd) : `${totalUsd.toFixed(2)} USD`;
    document.getElementById('nifanAmountInWords').textContent = words;
  }
  if (document.getElementById('djModalTotalUsd')) document.getElementById('djModalTotalUsd').textContent = fmtUsd(totalUsd);
  if (document.getElementById('djModalTotalEtb')) document.getElementById('djModalTotalEtb').textContent = `${totalEtb.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
}

function recalcDjModalDemurrage() {
  const box = document.getElementById('djCalcSummaryBox');
  const expEl = document.getElementById('djCalcFreeExpiry');
  const topExpEl = document.getElementById('djTillDateInput');
  if (!box || typeof window.calculateDemurrage !== 'function') return;

  const line = document.getElementById('djCalcLine')?.value || 'MAERSK';
  const ctrType = document.getElementById('djCalcCtrType')?.value || "1*20' GP";
  const ctrCount = Number(document.getElementById('djCalcCtrCount')?.value) || 1;
  const arrivalDate = document.getElementById('djCalcArrivalDate')?.value || '';
  const freeDays = document.getElementById('djCalcFreeDays')?.value ?? 10;
  const actualReturnDate = document.getElementById('djCalcActualReturn')?.value || '';
  const depositUsd = Number(document.getElementById('djCalcDepositUsd')?.value) || 0;
  const tier1Rate = document.getElementById('djCalcTier1Rate')?.value;
  const tier2Rate = document.getElementById('djCalcTier2Rate')?.value;

  if (!arrivalDate) {
    lastDjDemurrageSummary = null;
    if (expEl) expEl.value = '';
    if (topExpEl) topExpEl.value = '';
    box.innerHTML = `<span class="text-slate-500">Enter Arrival Date and Free Days to auto-calculate Free Expiry Date, then enter Actual Return Date for demurrage settlement.</span>`;
    return;
  }

  const res = window.calculateDemurrage({
    shippingLine: line,
    containerType: ctrType,
    containerCount: ctrCount,
    arrivalDate,
    freeDays,
    actualReturnDate,
    depositUsd,
    tier1Rate: tier1Rate !== '' ? tier1Rate : null,
    tier2Rate: tier2Rate !== '' ? tier2Rate : null
  });
  lastDjDemurrageSummary = res;

  // Auto-fill Free Expiry Date (Arrival + Free Days)
  if (expEl) expEl.value = res.freeExpiryDate || '';
  if (topExpEl) topExpEl.value = res.freeExpiryDate || '';

  const badgeCls = res.status === 'REFUND_DUE'
    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
    : res.status === 'EXTRA_PAYABLE'
      ? 'bg-rose-100 text-rose-800 border-rose-300'
      : 'bg-slate-100 text-slate-700 border-slate-300';

  box.innerHTML = `
    <div class="flex flex-wrap items-center gap-3 text-slate-700">
      <span>Free Expiry: <strong class="text-slate-900">${escapeHtml(res.freeExpiryDate || '—')}</strong></span>
      <span>Overdue: <strong class="${res.actualOverdueDays > 0 ? 'text-rose-700' : 'text-emerald-700'}">${res.actualOverdueDays}d</strong></span>
      <span>Tiers: <strong>${res.tier1Days}d (T1) / ${res.tier2Days}d (T2+)</strong></span>
      <span>Actual Cost: <strong class="text-slate-900">$${res.actualCostUsd.toFixed(2)}</strong></span>
      ${res.depositUsd > 0 ? `<span>Deposit: <strong>$${res.depositUsd.toFixed(2)}</strong></span>` : ''}
    </div>
    <span class="px-2.5 py-0.5 rounded-full border font-bold ${badgeCls}">${escapeHtml(res.message)}</span>
  `;
}

function applyDemurrageToDjModal() {
  recalcDjModalDemurrage();
  if (!lastDjDemurrageSummary) {
    alert('⚠️ Please enter Arrival Date and Predicted/Actual Return Date first.');
    return;
  }
  const actualCost = Number(lastDjDemurrageSummary.actualCostUsd || 0);
  const demInput = document.getElementById('djDemurrageInput');
  if (demInput) demInput.value = actualCost.toFixed(2);

  const nifanDem = nifanLineItems.find(it => Number(it.num) === 2 || String(it.description || '').toLowerCase().includes('demurrage'));
  if (nifanDem) {
    nifanDem.amountUsd = Number(actualCost.toFixed(2));
    nifanDem.reference = `${lastDjDemurrageSummary.shippingLine} (${lastDjDemurrageSummary.actualOverdueDays}d)`;
  }

  const remarksEl = document.getElementById('nifanRemarks');
  if (remarksEl) {
    remarksEl.value = `Demurrage (${lastDjDemurrageSummary.shippingLine}, ${lastDjDemurrageSummary.actualOverdueDays} overdue days): $${actualCost.toFixed(2)} · ${lastDjDemurrageSummary.message}`;
  }

  const agentVal = document.getElementById('djModalAgentSelect')?.value || 'Alpha';
  if (String(agentVal).toLowerCase() === 'nifan') {
    renderNifanInvoiceItems();
    recalcNifanInvoice();
  } else {
    recalcDjModalTotals();
  }
  showToast(`✅ Applied $${actualCost.toFixed(2)} demurrage to cost sheet!`, 'success');
}

function printNifanInvoice() {
  const consignee = document.getElementById('nifanConsigneeInput')?.value || '—';
  const ref = document.getElementById('nifanReferenceInput')?.value || '—';
  const desc = document.getElementById('nifanDescriptionInput')?.value || '—';
  const bl = document.getElementById('nifanBlInput')?.value || '—';
  const opNo = document.getElementById('nifanOperationNo')?.value || '—';
  const ctr = document.getElementById('nifanContainerInput')?.value || '—';
  const forwarder = document.getElementById('nifanForwarder')?.value || '—';
  const shipper = document.getElementById('nifanShipper')?.value || '—';
  const invNo = document.getElementById('nifanInvoiceNo')?.value || '—';
  const invDate = document.getElementById('nifanInvoiceDate')?.value || new Date().toISOString().split('T')[0];
  const decEth = document.getElementById('nifanDecNoEth')?.value || '—';
  const status = document.getElementById('nifanStatus')?.value || 'OPEN';
  const djfRate = Number(document.getElementById('nifanDjfRate')?.value) || 175;
  const remarks = document.getElementById('nifanRemarks')?.value || '';
  const accountRaw = document.getElementById('nifanAccountNo')?.value || '—';

  const g1 = nifanLineItems.filter(it => Number(it.group) === 1);
  const g2 = nifanLineItems.filter(it => Number(it.group) !== 1);
  const sub1 = g1.reduce((s, it) => s + (Number(it.amountUsd) || 0), 0);
  const sub2 = g2.reduce((s, it) => s + (Number(it.amountUsd) || 0), 0);
  const customValid = nifanCustomRows.filter(r => r.label || Number(r.amountUsd) > 0);
  const customSum = customValid.reduce((s, r) => s + (Number(r.amountUsd) || 0), 0);
  const totalUsd = Number((sub1 + sub2 + customSum).toFixed(2));
  const words = typeof window.numberToWordsUsd === 'function' ? window.numberToWordsUsd(totalUsd) : `${totalUsd.toFixed(2)} USD`;

  const fmt = (v) => Number(v || 0) === 0 ? '-' : Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const win = window.open('', '_blank', 'width=860,height=950');
  if (!win) {
    alert('Please allow popups to print the NIFAN Invoice.');
    return;
  }

  win.document.write(`<!DOCTYPE html>
  <html>
  <head>
    <title>NIFAN Invoice - ${escapeHtml(invNo)}</title>
    <style>
      body { font-family: 'Times New Roman', Georgia, serif; color: #000; margin: 24px 32px; font-size: 13px; }
      .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 10px; }
      .logo-box { display: flex; flex-direction: column; align-items: center; }
      .nt-badge { font-family: Arial, sans-serif; font-size: 38px; font-weight: 900; letter-spacing: -2px; line-height: 1; }
      .nt-sub { font-family: Arial, sans-serif; font-size: 10px; font-weight: 700; letter-spacing: 1px; margin-top: 2px; }
      .co-info { text-align: left; flex: 1; padding-left: 24px; }
      .co-title { font-family: Arial, sans-serif; font-size: 20px; font-weight: 700; letter-spacing: 0.5px; }
      .co-contact { font-family: Arial, sans-serif; font-size: 11px; margin-top: 4px; color: #222; }
      .inv-title { text-align: center; font-size: 16px; font-weight: 700; letter-spacing: 1px; margin: 8px 0 10px; }
      .meta-wrap { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-bottom: 8px; }
      table { width: 100%; border-collapse: collapse; }
      .meta td { border: 1px solid #000; padding: 4px 7px; font-size: 12px; vertical-align: top; }
      .meta td.lbl { font-weight: 700; width: 38%; background: #fafafa; }
      .remarks-tbl td { border: 1px solid #000; padding: 5px 8px; font-size: 12px; margin-top: 6px; }
      .items { margin-top: 8px; }
      .items th, .items td { border: 1px solid #000; padding: 5px 8px; font-size: 12px; }
      .items th { background: #f2f2f2; text-align: center; font-family: Arial, sans-serif; font-weight: 700; }
      .num { text-align: right; font-family: 'Courier New', monospace; font-weight: 600; white-space: nowrap; }
      .sub-row td { font-weight: 700; background: #fafafa; }
      .total-row td { font-weight: 900; font-size: 13px; background: #f3f3f3; }
      .words-box { border: 1px solid #000; padding: 7px 10px; margin-top: 12px; font-size: 12px; font-weight: 700; text-transform: uppercase; }
      .acc-line { margin-top: 6px; font-size: 12px; font-weight: 600; }
      .footer-box { border: 1px solid #000; padding: 8px 12px; margin-top: 12px; font-weight: 700; letter-spacing: 0.5px; width: 65%; }
      .print-bar { text-align: right; margin-bottom: 12px; }
      @media print { .print-bar { display: none; } body { margin: 12mm; } }
    </style>
  </head>
  <body>
    <div class="print-bar">
      <button onclick="window.print()" style="padding:8px 18px;font-weight:bold;background:#0f172a;color:#fff;border:none;border-radius:6px;cursor:pointer;">Print NIFAN Invoice</button>
    </div>
    <div class="header">
      <div class="logo-box">
        <div class="nt-badge">NT</div>
        <div class="nt-sub">TRANSIT &amp; TRANSPORT</div>
      </div>
      <div class="co-info">
        <div class="co-title">NIFAN TRANSIT &amp; TRANSPORT</div>
        <div class="co-contact">Mob: +25377814467 &nbsp;&nbsp; email: fktefera@yahoo.com</div>
      </div>
    </div>
    <div class="inv-title">INVOICE</div>
    <div class="meta-wrap">
      <table class="meta">
        <tr><td class="lbl">Consignee</td><td>${escapeHtml(consignee)}</td></tr>
        <tr><td class="lbl">Reference</td><td>${escapeHtml(ref)}</td></tr>
        <tr><td class="lbl">Description</td><td>${escapeHtml(desc)}</td></tr>
        <tr><td class="lbl">B/L</td><td>${escapeHtml(bl)}</td></tr>
        <tr><td class="lbl">Operation.No</td><td>${escapeHtml(opNo)}</td></tr>
        <tr><td class="lbl">Container no.</td><td>${escapeHtml(ctr)}</td></tr>
      </table>
      <table class="meta">
        <tr><td class="lbl">Freight forwarder</td><td>${escapeHtml(forwarder)}</td></tr>
        <tr><td class="lbl">Shipper</td><td>${escapeHtml(shipper)}</td></tr>
        <tr><td class="lbl">Invoice N&deg;</td><td><strong>${escapeHtml(invNo)}</strong></td></tr>
        <tr><td class="lbl">Date</td><td>${escapeHtml(invDate)}</td></tr>
        <tr><td class="lbl">Declaration No ETH</td><td>${escapeHtml(decEth)}</td></tr>
        <tr><td class="lbl">Status</td><td><strong>${escapeHtml(status)}</strong></td></tr>
      </table>
    </div>
    <table class="remarks-tbl">
      <tr>
        <td style="width:18%;font-weight:700;background:#fafafa;">REMARKS</td>
        <td>${escapeHtml(remarks)}</td>
      </tr>
    </table>
    <table class="items">
      <thead>
        <tr>
          <th style="width:6%;">#</th>
          <th style="width:46%;">Description</th>
          <th style="width:26%;">Reference</th>
          <th style="width:22%;">AMOUNT USD</th>
        </tr>
      </thead>
      <tbody>
        ${g1.map(it => `<tr><td style="text-align:center;">${it.num}</td><td>${escapeHtml(it.description)}</td><td>${escapeHtml(it.reference || '')}</td><td class="num">${fmt(it.amountUsd)}</td></tr>`).join('')}
        <tr class="sub-row"><td colspan="3" style="text-align:right;">Sub Total 1</td><td class="num">${sub1.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td></tr>
        ${g2.map(it => `<tr><td style="text-align:center;">${it.num}</td><td>${escapeHtml(it.description)}</td><td>${escapeHtml(it.reference || '')}</td><td class="num">${fmt(it.amountUsd)}</td></tr>`).join('')}
        <tr class="sub-row"><td colspan="3" style="text-align:right;">Sub Total 2</td><td class="num">${sub2.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td></tr>
        ${customValid.map((r, i) => `<tr><td style="text-align:center;">+${i + 1}</td><td>${escapeHtml(r.label || 'Other')}</td><td>${escapeHtml(r.reference || '')}</td><td class="num">${fmt(r.amountUsd)}</td></tr>`).join('')}
        <tr class="total-row">
          <td colspan="3" style="text-align:right;">Total USD ($1 = ${djfRate} Djf)</td>
          <td class="num">${totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
      </tbody>
    </table>
    <div class="words-box">AMOUNT IN WORD: ${escapeHtml(words)}</div>
    <div class="acc-line">Account: ${escapeHtml(accountRaw)}</div>
    <div class="footer-box">THANKS FOR YOUR COLLABORATION</div>
  </body>
  </html>`);
  win.document.close();
}

function openDjCostsModal(jobId) {
  const job = cachedDjJobs.find(j => j.id === jobId) || currentJobs.find(j => j.id === jobId) || activeCockpitJob;
  if (!job) return;
  activeDjModalJobId = job.id;

  const dj = job.djCosts || {};
  const agentVal = dj.agentType || job.djAgent || 'Alpha';
  const displayAgent = (agentVal === 'Other' && job.djAgentOther) ? `${agentVal} (${job.djAgentOther})` : agentVal;

  document.getElementById('djModalJobLabel').textContent = `File: ${job.fileRefNumber} • ${job.consignee?.name || ''} • ${job.containerNumber || ''} • Agent: ${displayAgent}`;
  if (document.getElementById('djModalAgentSelect')) {
    document.getElementById('djModalAgentSelect').value = ['Alpha', 'Nifan', 'Multimodal', 'Other'].includes(agentVal) ? agentVal : 'Other';
  }

  // Populate shared Demurrage Calculator panel
  const lineSel = document.getElementById('djCalcLine');
  if (lineSel) {
    const up = String(job.shippingLine || '').toUpperCase();
    lineSel.value = up.includes('CMA') ? 'CMA CGM' : up.includes('PIL') ? 'PIL' : up.includes('AFRICA') ? 'AFRICA SHIPPING AGENCY' : 'MAERSK';
  }
  const ctrTypeSel = document.getElementById('djCalcCtrType');
  if (ctrTypeSel) ctrTypeSel.value = job.containerType || "1*20' GP";
  if (document.getElementById('djCalcCtrCount')) {
    document.getElementById('djCalcCtrCount').value = Math.max(1, Number(job.containersCount) || (Array.isArray(job.containers) ? job.containers.length : 1));
  }
  if (document.getElementById('djCalcArrivalDate')) document.getElementById('djCalcArrivalDate').value = job.arrivalDate || '';
  if (document.getElementById('djCalcFreeDays')) document.getElementById('djCalcFreeDays').value = job.freeDaysRemaining ?? 10;
  if (document.getElementById('djCalcActualReturn')) document.getElementById('djCalcActualReturn').value = job.actualReturnDate || '';
  if (document.getElementById('djCalcDepositUsd')) document.getElementById('djCalcDepositUsd').value = job.demurrageDepositUsd || '';
  if (document.getElementById('djCalcTier1Rate')) document.getElementById('djCalcTier1Rate').value = job.demurrageTier1Rate ?? dj.demurrageTier1Rate ?? '';
  if (document.getElementById('djCalcTier2Rate')) document.getElementById('djCalcTier2Rate').value = job.demurrageTier2Rate ?? dj.demurrageTier2Rate ?? '';
  recalcDjModalDemurrage();

  // Populate Case A fields
  document.getElementById('djTillDateInput').value = document.getElementById('djCalcFreeExpiry')?.value || job.tillDate || job.predictedReturnDate || '';
  document.getElementById('djInvDateInput').value = job.djInvDate || '';
  document.getElementById('djRateInput').value = dj.exchangeRate || job.exchangeRate || 161.8102;
  document.getElementById('djTransportEtbInput').value = dj.transportEtb || 0;

  const map = {
    djDeclInput: dj.declaration,
    djDemurrageInput: dj.demurrage,
    djServiceInput: dj.service,
    djPortInput: dj.portCharges,
    djAgentInput: dj.agentFee,
    djCorrectionInput: dj.correction,
    djCapitainerieInput: dj.capitainerie,
    djSealInput: dj.seal,
    djCustomInput: dj.custom,
    djEctnInput: dj.ectn,
    djOffloadingInput: dj.offloading,
    djLabourInput: dj.labour,
    djTransferInput: dj.transferCharge,
    djOfficeInput: dj.officeCharge,
    djDoctInput: dj.doct
  };
  Object.entries(map).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.value = val || 0;
  });

  customRowsCaseA = Array.isArray(dj.customItems) ? dj.customItems.map(r => ({ ...r })) : [];
  nifanCustomRows = Array.isArray(dj.customItems) ? dj.customItems.map(r => ({ ...r })) : [];
  renderCustomRowsCaseA();

  // Populate Case B (NIFAN editable fields)
  const ni = dj.nifanInvoice || {};
  if (document.getElementById('nifanConsigneeInput')) document.getElementById('nifanConsigneeInput').value = ni.consignee || job.consignee?.name || job.consigneeName || '';
  if (document.getElementById('nifanReferenceInput')) document.getElementById('nifanReferenceInput').value = ni.reference || job.fileRefNumber || '';
  if (document.getElementById('nifanDescriptionInput')) document.getElementById('nifanDescriptionInput').value = ni.description || job.cargoDescription || '';
  if (document.getElementById('nifanOperationNo')) document.getElementById('nifanOperationNo').value = ni.operationNo || '';
  if (document.getElementById('nifanBlInput')) document.getElementById('nifanBlInput').value = ni.blNumber || job.blNumber || '';
  if (document.getElementById('nifanContainerInput')) document.getElementById('nifanContainerInput').value = ni.containerNo || job.containerNumber || '';

  if (document.getElementById('nifanInvoiceNo')) document.getElementById('nifanInvoiceNo').value = ni.invoiceNo || '';
  if (document.getElementById('nifanInvoiceDate')) document.getElementById('nifanInvoiceDate').value = ni.invoiceDate || new Date().toISOString().split('T')[0];
  if (document.getElementById('nifanForwarder')) document.getElementById('nifanForwarder').value = ni.freightForwarder || '';
  if (document.getElementById('nifanShipper')) document.getElementById('nifanShipper').value = ni.shipper || '';
  if (document.getElementById('nifanDecNoEth')) document.getElementById('nifanDecNoEth').value = ni.declarationNoEth || (job.declaration?.decNumber || '');
  if (document.getElementById('nifanStatus')) document.getElementById('nifanStatus').value = ni.status || 'OPEN';
  if (document.getElementById('nifanDjfRate')) document.getElementById('nifanDjfRate').value = ni.djfRate || 175;
  if (document.getElementById('nifanRemarks')) document.getElementById('nifanRemarks').value = ni.remarks || '';
  if (document.getElementById('nifanAccountNo')) document.getElementById('nifanAccountNo').value = ni.accountNo ? `${ni.accountNo}${ni.bankName ? ' • ' + ni.bankName : ''}` : '';

  // Populate Default NIFAN Line Items (Items 1–8 matching Image #1)
  nifanLineItems = Array.isArray(ni.items) && ni.items.length > 0
    ? ni.items.map(it => ({ ...it }))
    : [
        { num: 1, description: 'Delivery order', reference: job.blNumber || '', amountUsd: dj.service || 0, group: 1 },
        { num: 2, description: 'Container demurrage charge', reference: 'Estimated Scale', amountUsd: dj.demurrage || 0, group: 1 },
        { num: 3, description: 'Correction Fee', reference: '', amountUsd: dj.correction || 0, group: 1 },
        { num: 4, description: 'Port Dues Charges', reference: 'Port Invoice', amountUsd: dj.portCharges || 0, group: 1 },
        { num: 5, description: 'Documentation charge', reference: '', amountUsd: dj.doct || 0, group: 1 },
        { num: 6, description: 'Gate pass Djibouti custom', reference: '', amountUsd: dj.custom || 0, group: 1 },
        { num: 7, description: 'Transfer charge', reference: '', amountUsd: dj.transferCharge || 0, group: 1 },
        { num: 8, description: 'Transit service charge & Commission', reference: 'Agency Fee', amountUsd: dj.agentFee || 0, group: 2 }
      ];

  renderNifanInvoiceItems();
  renderNifanCustomRows();
  onDjModalAgentChange(agentVal);

  document.getElementById('modalDjCosts').classList.remove('hidden');
  refreshIcons();
}

function recalcDjModalTotals() {
  let totalUsd = 0;
  document.querySelectorAll('#modalDjCosts .dj-usd-input').forEach(el => {
    totalUsd += Number(el.value) || 0;
  });
  const customSum = customRowsCaseA.reduce((s, r) => s + (Number(r.amountUsd) || 0), 0);
  totalUsd += customSum;

  const rate = Number(document.getElementById('djRateInput')?.value) || 161.8102;
  const trans = Number(document.getElementById('djTransportEtbInput')?.value) || 0;
  const totalEtb = (totalUsd * rate) + trans;

  document.getElementById('djModalTotalUsd').textContent = `$${totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  document.getElementById('djModalTotalEtb').textContent = `${totalEtb.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
}

async function submitDjCostsModal() {
  if (!activeDjModalJobId) return;
  const agentVal = document.getElementById('djModalAgentSelect')?.value || 'Alpha';
  const isNifan = String(agentVal || '').toLowerCase() === 'nifan';

  const freeExp = document.getElementById('djCalcFreeExpiry')?.value || document.getElementById('djTillDateInput')?.value || null;
  const actRet = document.getElementById('djCalcActualReturn')?.value || null;
  const effectiveRet = actRet || freeExp || null;
  const accRaw = (document.getElementById('nifanAccountNo')?.value || '').split('•');

  const payload = {
    agentType: agentVal,
    returnDate: effectiveRet,
    tillDate: freeExp || effectiveRet,
    predictedReturnDate: freeExp,
    actualReturnDate: actRet,
    demurrageDepositUsd: Number(document.getElementById('djCalcDepositUsd')?.value) || 0,
    demurrageTier1Rate: document.getElementById('djCalcTier1Rate')?.value ?? '',
    demurrageTier2Rate: document.getElementById('djCalcTier2Rate')?.value ?? '',
    shippingLine: document.getElementById('djCalcLine')?.value || 'MAERSK',
    containerType: document.getElementById('djCalcCtrType')?.value || "1*20' GP",
    containersCount: Math.max(1, Number(document.getElementById('djCalcCtrCount')?.value) || 1),
    arrivalDate: document.getElementById('djCalcArrivalDate')?.value || null,
    freeDaysRemaining: Number(document.getElementById('djCalcFreeDays')?.value ?? 10),
    demurrageSummary: lastDjDemurrageSummary,
    djInvDate: document.getElementById('djInvDateInput')?.value || null,
    exchangeRate: Number(document.getElementById('djRateInput')?.value) || 161.8102,
    transportEtb: Number(document.getElementById('djTransportEtbInput')?.value) || 0,
    declaration: Number(document.getElementById('djDeclInput')?.value) || 0,
    demurrage: Number(document.getElementById('djDemurrageInput')?.value) || 0,
    service: Number(document.getElementById('djServiceInput')?.value) || 0,
    portCharges: Number(document.getElementById('djPortInput')?.value) || 0,
    agentFee: Number(document.getElementById('djAgentInput')?.value) || 0,
    correction: Number(document.getElementById('djCorrectionInput')?.value) || 0,
    capitainerie: Number(document.getElementById('djCapitainerieInput')?.value) || 0,
    seal: Number(document.getElementById('djSealInput')?.value) || 0,
    custom: Number(document.getElementById('djCustomInput')?.value) || 0,
    ectn: Number(document.getElementById('djEctnInput')?.value) || 0,
    offloading: Number(document.getElementById('djOffloadingInput')?.value) || 0,
    labour: Number(document.getElementById('djLabourInput')?.value) || 0,
    transferCharge: Number(document.getElementById('djTransferInput')?.value) || 0,
    officeCharge: Number(document.getElementById('djOfficeInput')?.value) || 0,
    doct: Number(document.getElementById('djDoctInput')?.value) || 0,
    customItems: isNifan ? nifanCustomRows : customRowsCaseA,
    nifanInvoice: isNifan ? {
      consignee: document.getElementById('nifanConsigneeInput')?.value || '',
      blNumber: document.getElementById('nifanBlInput')?.value || '',
      containerNo: document.getElementById('nifanContainerInput')?.value || '',
      description: document.getElementById('nifanDescriptionInput')?.value || '',
      invoiceNo: document.getElementById('nifanInvoiceNo')?.value || '',
      invoiceDate: document.getElementById('nifanInvoiceDate')?.value || '',
      freightForwarder: document.getElementById('nifanForwarder')?.value || '',
      shipper: document.getElementById('nifanShipper')?.value || '',
      reference: document.getElementById('nifanReferenceInput')?.value || '',
      operationNo: document.getElementById('nifanOperationNo')?.value || '',
      declarationNoEth: document.getElementById('nifanDecNoEth')?.value || '',
      status: document.getElementById('nifanStatus')?.value || 'OPEN',
      djfRate: Number(document.getElementById('nifanDjfRate')?.value) || 175,
      remarks: document.getElementById('nifanRemarks')?.value || '',
      accountNo: (accRaw[0] || '').trim(),
      bankName: (accRaw[1] || '').trim(),
      items: nifanLineItems
    } : null
  };

  try {
    const res = await fetch(`/api/jobs/${activeDjModalJobId}/dj-costs`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      closeModal('modalDjCosts');
      alert('✅ Djibouti Cost Sheet & Invoice saved!');
      await loadDjSheet();
      if (activeCockpitJob && activeCockpitJob.id === activeDjModalJobId) {
        await loadJobCockpit(activeDjModalJobId);
      }
      await loadDashboardData();
    } else {
      const err = await res.json().catch(() => ({}));
      alert(`Error: ${err.error || 'Failed to save Djibouti cost sheet'}`);
    }
  } catch (err) {
    console.error('Error saving DJ costs:', err);
  }
}

let cachedClientsSummary = [];

async function loadClientsSummary() {
  try {
    const res = await fetch('/api/clients/summary');
    if (res.ok) {
      cachedClientsSummary = await res.json();
      renderClientsSummaryTable();
    }
  } catch (err) {
    console.error('Error loading clients summary:', err);
  }
}

function renderClientsSummaryTable() {
  const tbody = document.getElementById('clientsSummaryTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  const q = (document.getElementById('clientSummarySearch')?.value || '').toLowerCase().trim();
  const list = q
    ? cachedClientsSummary.filter(c =>
        (c.clientName || '').toLowerCase().includes(q) ||
        (c.tin || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q)
      )
    : cachedClientsSummary;

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" class="text-center py-8 text-slate-400 italic">No client account records found.</td></tr>`;
    return;
  }

  list.forEach((c, idx) => {
    const tr = document.createElement('tr');
    tr.className = 'border-b border-slate-100 hover:bg-slate-50';

    const bal = Number(c.netBalance || 0);
    const balClass = bal < 0 ? 'text-rose-600 font-black' : bal > 0 ? 'text-emerald-600 font-black' : 'text-slate-600 font-bold';
    const balLabel = bal < 0 ? 'OWES NOHADA' : bal > 0 ? 'CREDIT / REFUND DUE' : 'SETTLED';

    tr.innerHTML = `
      <td class="text-center font-bold text-slate-400">${idx + 1}</td>
      <td><div class="font-bold text-slate-900">${c.clientName}</div></td>
      <td>
        <div class="font-mono text-[11px] text-slate-700">${c.tin || '—'}</div>
        <div class="text-[10px] text-slate-400">${c.phone || ''}</div>
      </td>
      <td class="text-center">
        <span class="font-bold text-slate-800">${c.jobCount}</span>
        <span class="text-[10px] text-slate-400">(${c.activeJobs} Act / ${c.clearedJobs} Clr)</span>
      </td>
      <td class="text-right tabular-nums font-semibold text-slate-800">${Number(c.totalOperatingCash || 0).toLocaleString()} ETB</td>
      <td class="text-right tabular-nums font-semibold text-rose-700">${Number(c.totalExpenses || 0).toLocaleString()} ETB</td>
      <td class="text-right tabular-nums font-semibold text-amber-700">${Number(c.totalGuaranteeCpo || 0).toLocaleString()} ETB</td>
      <td class="text-right tabular-nums">
        <div class="${balClass}">${bal > 0 ? '+' : ''}${bal.toLocaleString()} ETB</div>
        <div class="text-[9px] font-bold tracking-wider text-slate-400">${balLabel}</div>
      </td>
      <td class="text-center">
        <button onclick="viewClientJobs('${c.clientName.replace(/'/g, "\\'")}')" class="btn-card-action">
          <i data-lucide="folder-open" class="w-3.5 h-3.5"></i>
          <span>View Files</span>
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  refreshIcons();
}

function viewClientJobs(clientName) {
  switchView('jobs');
  const input = document.getElementById('filterConsignee');
  if (input) input.value = clientName;
  applyFilters();
}

function filterByPortAndSwitch(port) {
  switchView('jobs');
  const portSelect = document.getElementById('filterPort');
  if (portSelect) portSelect.value = port;
  applyFilters();
}

// -----------------------------------------------------------------------------
// 9b. MULTI-BANK CPO REGISTRY (Excel Digital Twin)
// -----------------------------------------------------------------------------
async function loadCpoTable() {
  try {
    const res = await fetch('/api/cpo');
    if (res.ok) {
      currentCpos = await res.json();
      filterAndRenderCpos();
    }
  } catch (err) {
    console.error('Error fetching CPOs:', err);
  }
}

function handleCpoSearch(e) {
  cpoSearchTerm = (e.target.value || '').toLowerCase().trim();
  cpoCurrentPage = 1;
  filterAndRenderCpos();
}

function applyCpoDropdownFilters() {
  cpoFilterBank = document.getElementById('cpoFilterBankSelect')?.value || 'ALL';
  cpoFilterStatus = document.getElementById('cpoFilterStatusSelect')?.value || 'ALL';
  cpoFilterType = document.getElementById('cpoFilterTypeSelect')?.value || 'ALL';
  cpoCurrentPage = 1;
  filterAndRenderCpos();
}

function filterCpoByBank(bank) {
  cpoFilterBank = bank;
  const select = document.getElementById('cpoFilterBankSelect');
  if (select) select.value = bank;

  ['ALL', 'Abyssinia', 'Ethiopia', 'Awash', 'Abukii'].forEach(b => {
    const btn = document.getElementById(`cpo-bank-${b}`);
    if (btn) {
      btn.className = b === bank
        ? 'px-2.5 py-1 font-bold rounded bg-[#0284c7] text-white'
        : 'px-2.5 py-1 font-bold rounded text-slate-600 hover:bg-slate-200';
    }
  });

  cpoCurrentPage = 1;
  filterAndRenderCpos();
}

function filterCpoByStatus(status) {
  cpoFilterStatus = status;
  const select = document.getElementById('cpoFilterStatusSelect');
  if (select) select.value = status;

  ['ALL', 'HELD', 'RETURNED'].forEach(s => {
    const btn = document.getElementById(`cpo-status-${s}`);
    if (btn) {
      btn.className = s === status
        ? 'px-2.5 py-0.5 rounded bg-slate-800 text-white'
        : 'px-2.5 py-0.5 rounded text-slate-600 hover:bg-slate-100';
    }
  });

  cpoCurrentPage = 1;
  filterAndRenderCpos();
}

function resetCpoFilters() {
  cpoSearchTerm = '';
  cpoFilterBank = 'ALL';
  cpoFilterStatus = 'ALL';
  cpoFilterType = 'ALL';
  cpoCurrentPage = 1;

  const searchInput = document.getElementById('cpoQuickSearchInput');
  if (searchInput) searchInput.value = '';

  const bankSelect = document.getElementById('cpoFilterBankSelect');
  if (bankSelect) bankSelect.value = 'ALL';

  const statusSelect = document.getElementById('cpoFilterStatusSelect');
  if (statusSelect) statusSelect.value = 'ALL';

  const typeSelect = document.getElementById('cpoFilterTypeSelect');
  if (typeSelect) typeSelect.value = 'ALL';

  ['ALL', 'Abyssinia', 'Ethiopia', 'Awash', 'Abukii'].forEach(b => {
    const btn = document.getElementById(`cpo-bank-${b}`);
    if (btn) {
      btn.className = b === 'ALL'
        ? 'px-2.5 py-1 font-bold rounded bg-[#0284c7] text-white'
        : 'px-2.5 py-1 font-bold rounded text-slate-600 hover:bg-slate-200';
    }
  });

  ['ALL', 'HELD', 'RETURNED'].forEach(s => {
    const btn = document.getElementById(`cpo-status-${s}`);
    if (btn) {
      btn.className = s === 'ALL'
        ? 'px-2.5 py-0.5 rounded bg-slate-800 text-white'
        : 'px-2.5 py-0.5 rounded text-slate-600 hover:bg-slate-100';
    }
  });

  filterAndRenderCpos();
}

function filterAndRenderCpos() {
  let list = [...(currentCpos || [])];

  // Quick search
  if (cpoSearchTerm) {
    const q = cpoSearchTerm.toLowerCase();
    list = list.filter(c =>
      (c.fileRefNumber || '').toLowerCase().includes(q) ||
      (c.consigneeName || '').toLowerCase().includes(q) ||
      (c.blNumber || '').toLowerCase().includes(q) ||
      (c.bank || '').toLowerCase().includes(q) ||
      (c.purpose || '').toLowerCase().includes(q) ||
      (c.remarks || '').toLowerCase().includes(q)
    );
  }

  // Status filter (ALL, HELD, RETURNED, UNPAID)
  if (currentCpoStatusFilter !== 'ALL') {
    if (currentCpoStatusFilter === 'UNPAID') {
      list = list.filter(c => c.status === 'UNPAID' || Number(c.netBalance || 0) < 0);
    } else {
      list = list.filter(c => c.status === currentCpoStatusFilter);
    }
  }

  // Update 4 Metric Summary Cards
  const totalExp = (currentCpos || []).reduce((s, c) => s + (Number(c.amount) || 0), 0);
  const heldCount = (currentCpos || []).filter(c => c.status === 'HELD').length;
  const returnedCount = (currentCpos || []).filter(c => c.status === 'RETURNED').length;
  const unpaidCount = (currentCpos || []).filter(c => c.status === 'UNPAID' || Number(c.netBalance || 0) < 0).length;

  if (document.getElementById('cpoTotalExposureCard')) {
    document.getElementById('cpoTotalExposureCard').innerHTML = `${totalExp.toLocaleString('en-US', { minimumFractionDigits: 2 })} <span class="text-xs font-bold text-slate-500">ETB</span>`;
  }
  if (document.getElementById('cpoHeldCardCount')) {
    document.getElementById('cpoHeldCardCount').textContent = `${heldCount} Held Guarantees`;
  }
  if (document.getElementById('cpoReturnedCardCount')) {
    document.getElementById('cpoReturnedCardCount').textContent = `${returnedCount} Returned`;
  }
  if (document.getElementById('cpoUnpaidCardCount')) {
    document.getElementById('cpoUnpaidCardCount').textContent = `${unpaidCount} Unpaid Files`;
  }

  filteredCposList = list;
  renderCpoTable(filteredCposList);
}

function filterCpoByStatus(status) {
  currentCpoStatusFilter = status;
  ['ALL', 'HELD', 'RETURNED', 'UNPAID'].forEach(s => {
    const btn = document.getElementById(`cpo-status-${s}`);
    if (btn) {
      if (s === status) {
        btn.className = 'px-3 py-1 rounded bg-slate-800 text-white shadow-2xs font-bold';
      } else {
        btn.className = 'px-3 py-1 rounded text-slate-600 hover:bg-slate-200 font-bold';
      }
    }
  });
  filterAndRenderCpos();
}

function renderCpoTable(cpos) {
  const tbody = document.getElementById('cpoMasterTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  const total = cpos.length;
  const pageSize = cpoPageSize === 'ALL' ? total || 1 : Number(cpoPageSize);
  const totalPages = Math.ceil(total / pageSize) || 1;
  if (cpoCurrentPage > totalPages) cpoCurrentPage = totalPages;
  if (cpoCurrentPage < 1) cpoCurrentPage = 1;

  const startIndex = (cpoCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, total);
  const pageItems = cpos.slice(startIndex, endIndex);

  const countEl = document.getElementById('cpoEntriesCount');
  if (countEl) {
    countEl.textContent = total > 0
      ? `Showing ${startIndex + 1} to ${endIndex} of ${total} records`
      : 'Showing 0 of 0 records';
  }

  renderPaginationControls('cpoPaginationControls', cpoCurrentPage, totalPages, 'setCpoPage');

  if (pageItems.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" class="text-center py-8 text-slate-400 italic font-medium">No CPO guarantee or deposit records found matching your filters.</td></tr>`;
    refreshIcons();
    return;
  }

  pageItems.forEach((cpo, index) => {
    const tr = document.createElement('tr');
    tr.className = 'border-b border-slate-100 hover:bg-slate-50 transition text-xs';

    const isUnpaid = cpo.status === 'UNPAID' || Number(cpo.netBalance || 0) < 0;
    const isHeld = cpo.status === 'HELD';

    let statusBadge = '<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-extrabold text-[10px] uppercase">🟢 RETURNED / SETTLED</span>';
    if (isUnpaid) {
      statusBadge = '<span class="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-extrabold text-[10px] uppercase">🔴 UNPAID DEBT</span>';
    } else if (isHeld) {
      statusBadge = '<span class="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-extrabold text-[10px] uppercase">🟡 HELD AT BANK</span>';
    }

    let actionBtn = `<span class="text-[11px] text-slate-400 font-semibold">Settled</span>`;
    if (isUnpaid) {
      actionBtn = `<button onclick="openReturnCpoModalByCpoId('${escapeHtml(cpo.id)}')" class="bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] px-2.5 py-1 rounded shadow-2xs flex items-center gap-1 mx-auto cursor-pointer"><i data-lucide="alert-triangle" class="w-3.5 h-3.5"></i><span>Pay Remaining</span></button>`;
    } else if (isHeld && cpo.category === 'GUARANTEE_CPO') {
      actionBtn = `<button onclick="openReturnCpoModalByCpoId('${escapeHtml(cpo.id)}')" class="bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] px-2.5 py-1 rounded shadow-2xs flex items-center gap-1 mx-auto cursor-pointer"><i data-lucide="corner-up-left" class="w-3.5 h-3.5"></i><span>Return CPO</span></button>`;
    }

    tr.innerHTML = `
      <td class="text-center font-bold text-slate-400 text-xs">${startIndex + index + 1}</td>
      <td>
        <span class="font-extrabold text-sky-800 text-xs cursor-pointer hover:underline" onclick="loadJobCockpit('${cpo.jobId}')">${cpo.fileRefNumber}</span>
      </td>
      <td>
        <div class="font-bold text-slate-900 text-xs">${escapeHtml(cpo.consigneeName)}</div>
        <div class="text-[10px] text-slate-500">B/L: ${escapeHtml(cpo.blNumber)}</div>
      </td>
      <td>
        <span class="bg-slate-100 text-slate-800 px-2 py-0.5 rounded text-xs font-semibold">${escapeHtml(cpo.bank)}</span>
        <div class="text-[10px] font-semibold text-sky-700 mt-0.5">${escapeHtml(cpo.depositedBy || 'By Nohada')}</div>
      </td>
      <td>
        <span class="font-bold text-xs ${cpo.category === 'GUARANTEE_CPO' ? 'text-amber-800' : 'text-sky-800'}">${escapeHtml(cpo.type)}</span>
      </td>
      <td class="font-black text-slate-900 text-xs tabular-nums text-right">${Number(cpo.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })} ETB</td>
      <td class="text-center">${statusBadge}</td>
      <td class="text-xs text-slate-600 max-w-xs truncate">${escapeHtml(cpo.remarks || cpo.purpose || '-')}</td>
      <td class="text-center">${actionBtn}</td>
    `;
    tbody.appendChild(tr);
  });

  refreshIcons();
}

function exportCpoTableToCSV() {
  let csv = 'File Ref,Consignee,B/L Number,Bank Account,Deposited By,Deposit Type,Amount (ETB),Status,Returned To,Return Date,Remarks\n';
  currentCpos.forEach(c => {
    csv += `"${c.fileRefNumber}","${c.consigneeName}","${c.blNumber}","${c.bank}","${c.depositedBy || 'By Nohada'}","${c.type}","${c.amount}","${c.status}","${c.returnedTo || ''}","${c.returnDate || ''}","${c.remarks || c.purpose || ''}"\n`;
  });
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.setAttribute('download', 'Nohada_MultiBank_CPO_Registry.csv');
  a.click();
}

function switchCockpitTab(tabName) {
  ['ledger', 'documents', 'assessment', 'containers'].forEach(t => {
    const content = document.getElementById(`cockpit-content-${t}`);
    if (content) content.classList.add('hidden');
    const btn = document.getElementById(`cockpit-tab-${t}`);
    if (btn) {
      btn.className = 'px-4 py-2 font-bold text-xs rounded-t-lg text-slate-600 hover:bg-slate-100 flex items-center gap-1.5';
    }
  });

  const activeBtn = document.getElementById(`cockpit-tab-${tabName}`);
  if (activeBtn) {
    activeBtn.className = 'px-4 py-2 font-bold text-xs rounded-t-lg bg-[#0284c7] text-white flex items-center gap-1.5';
  }

  const targetContent = document.getElementById(`cockpit-content-${tabName}`);
  if (targetContent) targetContent.classList.remove('hidden');
  refreshIcons();
}

function filterTab(tab) {
  currentTabFilter = tab;
  jobsCurrentPage = 1;
  ['all', 'active', 'cleared', 'finalised'].forEach(t => {
    const btn = document.getElementById(`tab-${t}`);
    if (btn) {
      btn.className = t === tab ? 'px-2.5 py-1 rounded bg-[#0284c7] text-white' : 'px-2.5 py-1 rounded text-slate-600 hover:text-slate-900';
    }
  });
  renderJobsTable(currentJobs);
}

function applyFilters() {
  const consignee = document.getElementById('filterConsignee')?.value.trim() || '';
  const tin = document.getElementById('filterTin')?.value.trim() || '';
  const bl = document.getElementById('filterBl')?.value.trim() || '';
  const port = document.getElementById('filterPort')?.value || 'ALL';
  const djAgent = document.getElementById('filterDjAgent')?.value || 'ALL';
  const division = document.getElementById('filterDivision')?.value || 'ALL';
  const modeOfOperation = document.getElementById('filterModeOperation')?.value || 'ALL';
  const assignedStaff = document.getElementById('filterStaff')?.value || 'ALL';
  const depositStatus = document.getElementById('filterDepositStatus')?.value || 'ALL';

  const search = consignee || tin || bl;
  let query = '?';
  if (search) query += `search=${encodeURIComponent(search)}&`;
  if (port && port !== 'ALL') query += `port=${encodeURIComponent(port)}&`;
  if (djAgent && djAgent !== 'ALL') query += `djAgent=${encodeURIComponent(djAgent)}&`;
  if (division && division !== 'ALL') query += `division=${encodeURIComponent(division)}&`;
  if (modeOfOperation && modeOfOperation !== 'ALL') query += `modeOfOperation=${encodeURIComponent(modeOfOperation)}&`;
  if (assignedStaff && assignedStaff !== 'ALL') query += `assignedStaff=${encodeURIComponent(assignedStaff)}&`;
  if (depositStatus && depositStatus !== 'ALL') query += `depositStatus=${encodeURIComponent(depositStatus)}`;

  jobsCurrentPage = 1;
  loadJobsTable(query);
}

function resetFilters() {
  if (document.getElementById('filterConsignee')) document.getElementById('filterConsignee').value = '';
  if (document.getElementById('filterTin')) document.getElementById('filterTin').value = '';
  if (document.getElementById('filterBl')) document.getElementById('filterBl').value = '';
  if (document.getElementById('filterPort')) document.getElementById('filterPort').value = 'ALL';
  if (document.getElementById('filterDjAgent')) document.getElementById('filterDjAgent').value = 'ALL';
  if (document.getElementById('filterDivision')) document.getElementById('filterDivision').value = 'ALL';
  if (document.getElementById('filterModeOperation')) document.getElementById('filterModeOperation').value = 'ALL';
  if (document.getElementById('filterStaff')) document.getElementById('filterStaff').value = 'ALL';
  if (document.getElementById('filterDepositStatus')) document.getElementById('filterDepositStatus').value = 'ALL';
  if (document.getElementById('tableQuickSearch')) document.getElementById('tableQuickSearch').value = '';
  jobsCurrentPage = 1;
  loadJobsTable();
}

function handleQuickSearch(e) {
  jobsCurrentPage = 1;
  renderJobsTable(currentJobs);
}

function closeModal(modalId) {
  const el = document.getElementById(modalId);
  if (el) el.classList.add('hidden');
}

function openModal(modalId) {
  const el = document.getElementById(modalId);
  if (el) {
    el.classList.remove('hidden');
    refreshIcons();
  }
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function openNewJobModal() {
  switchView('newjob');
}

let activeProfileJob = null;

function openJobProfileView(jobId) {
  const job = (currentJobs || []).find(j => j.id === jobId || j.fileRefNumber === jobId);
  if (!job) {
    alert('Job file details not found.');
    return;
  }
  activeProfileJob = job;

  const breadcrumbRef = document.getElementById('jobProfileBreadcrumbRef');
  const mainTitle = document.getElementById('jobProfileMainTitle');
  const divBadge = document.getElementById('jobProfileDivBadge');
  const statusBadge = document.getElementById('jobProfileStatusBadge');
  const subtitle = document.getElementById('jobProfileSubtitle');
  const container = document.getElementById('jobProfileCardsContainer');

  const consigneeName = job.consignee?.name || job.consigneeName || 'N/A';
  const clientName = job.clientName || job.customerName || consigneeName;
  const tin = job.consignee?.tin || job.consigneeTin || 'N/A';
  const phone = job.consignee?.phone || job.consigneePhone || 'N/A';
  const address = job.consignee?.address || job.consigneeAddress || 'N/A';
  const rep = job.consignee?.customerRep || job.consigneeRep || 'N/A';
  const assignedStaff = job.assignedStaff || '—';
  const mode = job.modeOfOperation || 'Unimodal';
  const mark = job.mark || 'CY/TO CY';
  const port = job.operationPort || 'MOJ';
  const djAgent = job.djAgent || '—';
  const decNo = job.declaration?.decNumber || 'Pending Dec';
  const blNo = job.blNumber || 'PENDING';
  const openingDate = job.openingDate || 'N/A';

  const depositsList = job.deposits || [];
  const firstDep = depositsList.length > 0 ? depositsList[0] : null;
  const depAmt = Number(job.initialDepositAmount || firstDep?.amount || 0);
  const depType = job.initialDepositType || firstDep?.type || 'Cash';
  const depBank = job.initialDepositBank || firstDep?.bank || 'Bank of Abyssinia (BOA)';
  const depCategory = job.initialDepositCategory || firstDep?.category || (depType === 'CPO Guarantee' ? 'GUARANTEE_CPO' : 'OPERATIONAL_CASH');
  const depDate = job.initialDepositDate || firstDep?.date || openingDate;
  const depAttachment = firstDep?.attachment || job.initialDepositAttachment || null;

  const totalCash = Number(job.totalDeposits || job.operatingCash || 0);
  const totalExp = Number(job.totalExpenses || 0);
  const netBal = Number(job.netBalance || 0);

  if (breadcrumbRef) breadcrumbRef.textContent = job.fileRefNumber;
  if (mainTitle) mainTitle.textContent = `${job.fileRefNumber} — ${consigneeName}`;
  if (divBadge) divBadge.textContent = job.division || 'ABM';
  if (statusBadge) statusBadge.textContent = (job.status || 'IN TRANSIT').toUpperCase();
  if (subtitle) subtitle.textContent = `Division: ${job.division || 'ABM'} Operations · Opening Date: ${openingDate}`;

  if (container) {
    container.innerHTML = `
      <!-- CARD 1: CONSIGNEE & CLIENT DETAILS (Matching Image 1:1) -->
      <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <h2 class="font-extrabold text-slate-900 text-sm border-b border-slate-100 pb-3 flex items-center justify-between">
          <span>Consignee &amp; Client Identity Details</span>
          <span class="text-xs font-bold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full border border-sky-100">CLIENT INFO</span>
        </h2>
        <div class="space-y-3.5 text-xs">
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">Consignee Name</span>
            <span class="font-bold text-slate-900 text-right">${escapeHtml(consigneeName)}</span>
          </div>
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">Client Name</span>
            <span class="font-bold text-sky-800 text-right">${escapeHtml(clientName)}</span>
          </div>
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">TIN Number</span>
            <span class="font-mono font-bold text-slate-800 text-right">${escapeHtml(tin)}</span>
          </div>
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">Phone Number</span>
            <span class="font-mono text-slate-800 text-right">${escapeHtml(phone)}</span>
          </div>
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">Client Address</span>
            <span class="text-slate-800 text-right">${escapeHtml(address)}</span>
          </div>
          <div class="flex justify-between">
            <span class="font-bold text-slate-500">Customer Representative</span>
            <span class="text-slate-800 text-right">${escapeHtml(rep)}</span>
          </div>
        </div>
      </div>

      <!-- CARD 2: FILE & STAFF ASSIGNMENT (Matching Image 1:1) -->
      <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <h2 class="font-extrabold text-slate-900 text-sm border-b border-slate-100 pb-3 flex items-center justify-between">
          <span>File &amp; Staff Assignment</span>
          <span class="text-xs font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100">FILE ASSIGNMENT</span>
        </h2>
        <div class="space-y-3.5 text-xs">
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">Company File Ref No.</span>
            <span class="font-mono font-extrabold text-sky-800 text-sm text-right">${escapeHtml(job.fileRefNumber)}</span>
          </div>
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">Division / Prefix</span>
            <span class="font-bold text-purple-800 bg-purple-100 px-2.5 py-0.5 rounded text-right">${escapeHtml(job.division || 'ABM')}</span>
          </div>
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">Assigned Staff</span>
            <span class="font-bold text-sky-900 bg-sky-100 px-2.5 py-0.5 rounded text-right">${escapeHtml(assignedStaff)}</span>
          </div>
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">Mode of Operation</span>
            <span class="font-bold text-indigo-800 bg-indigo-100 px-2.5 py-0.5 rounded text-right">${escapeHtml(mode)}</span>
          </div>
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">Mark (የዕቃ ምልክት)</span>
            <span class="font-mono font-bold text-slate-800 text-right">${escapeHtml(mark)}</span>
          </div>
          <div class="flex justify-between">
            <span class="font-bold text-slate-500">File Opening Date</span>
            <span class="font-semibold text-slate-800 text-right">${escapeHtml(openingDate)}</span>
          </div>
        </div>
      </div>

      <!-- CARD 3: CUSTOMS & DRY PORT OPERATIONS (Matching Image 1:1) -->
      <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <h2 class="font-extrabold text-slate-900 text-sm border-b border-slate-100 pb-3 flex items-center justify-between">
          <span>Customs &amp; Dry Port Operations</span>
          <span class="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">LOGISTICS</span>
        </h2>
        <div class="space-y-3.5 text-xs">
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">Operation Port</span>
            <span class="font-bold text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded text-right">${escapeHtml(port)}</span>
          </div>
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">Djibouti Agent</span>
            <span class="font-semibold text-slate-800 text-right">${escapeHtml(djAgent)}</span>
          </div>
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">Customs Dec No.</span>
            <span class="font-mono font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded text-right">${escapeHtml(decNo)}</span>
          </div>
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">Bill of Lading (B/L)</span>
            <span class="font-mono text-slate-800 text-right">${escapeHtml(blNo)}</span>
          </div>
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">Primary Container</span>
            <span class="font-mono text-slate-800 text-right">${escapeHtml(job.containerNumber || 'PENDING')}</span>
          </div>
          <div class="flex justify-between">
            <span class="font-bold text-slate-500">Clearance Status</span>
            <span class="font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded text-right">${escapeHtml(job.status || 'In Transit')}</span>
          </div>
        </div>
      </div>

      <!-- CARD 4: INITIAL DEPOSIT & FINANCIAL SUMMARY (Matching Image 1:1) -->
      <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <h2 class="font-extrabold text-slate-900 text-sm border-b border-slate-100 pb-3 flex items-center justify-between">
          <span>Initial Deposit &amp; Financial Summary</span>
          <span class="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-100">FINANCIALS</span>
        </h2>
        <div class="space-y-3.5 text-xs">
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">Initial Deposit Amount</span>
            <span class="font-extrabold text-emerald-700 text-sm text-right">${depAmt > 0 ? depAmt.toLocaleString() + ' ETB' : 'No Deposit Registered'}</span>
          </div>
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">Payment Type</span>
            <span class="font-bold text-slate-800 text-right">${escapeHtml(depType)}</span>
          </div>
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">Deposit Date</span>
            <span class="text-slate-800 text-right">${escapeHtml(depDate || 'N/A')}</span>
          </div>
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">Bank Account</span>
            <span class="text-slate-800 font-semibold text-right">${escapeHtml(depBank)}</span>
          </div>
          <div class="flex justify-between border-b border-slate-50 pb-2">
            <span class="font-bold text-slate-500">Net Running Balance</span>
            <span class="font-extrabold text-right ${netBal < 0 ? 'text-rose-600' : 'text-emerald-600'}">${netBal > 0 ? '+' : ''}${netBal.toLocaleString()} ETB</span>
          </div>
          <div class="flex justify-between items-center">
            <span class="font-bold text-slate-500">Bank Receipt Screenshot</span>
            <div>
              ${depAttachment ? `
                <div class="flex items-center gap-2">
                  <img src="${escapeHtml(depAttachment.url || depAttachment)}" alt="Receipt" class="w-10 h-10 object-cover rounded border border-slate-300 cursor-pointer" onclick="viewReceiptImage('${escapeHtml(job.fileRefNumber)}', '${escapeHtml(depAttachment.url || depAttachment)}')">
                  <button type="button" onclick="viewReceiptImage('${escapeHtml(job.fileRefNumber)}', '${escapeHtml(depAttachment.url || depAttachment)}')" class="text-xs font-bold text-sky-700 hover:underline">
                    View Image 🔍
                  </button>
                </div>
              ` : '<span class="text-slate-400 font-normal">No receipt attachment</span>'}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  switchView('job-profile');
}

function loadJobCockpitFromProfile() {
  if (activeProfileJob) {
    loadJobCockpit(activeProfileJob.id);
  }
}

function printA4JobFileSummary() {
  if (!activeProfileJob) return;
  const win = window.open('', '_blank');
  if (!win) {
    alert('Please allow popups to print the A4 Job File Summary.');
    return;
  }

  const job = activeProfileJob;
  const consigneeName = job.consignee?.name || job.consigneeName || 'N/A';
  const clientName = job.clientName || job.customerName || consigneeName;
  const tin = job.consignee?.tin || job.consigneeTin || 'N/A';
  const phone = job.consignee?.phone || job.consigneePhone || 'N/A';

  win.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Job File Summary — ${job.fileRefNumber}</title>
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #1e293b; line-height: 1.5; }
        .header { border-bottom: 3px solid #0284c7; padding-bottom: 15px; margin-bottom: 20px; display: flex; justify-content: space-between; }
        .company { font-size: 22px; font-weight: 800; color: #0284c7; text-transform: uppercase; }
        .sub { font-size: 12px; color: #64748b; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
        .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; }
        .card-title { font-weight: 800; font-size: 14px; color: #0284c7; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; margin-bottom: 10px; }
        .row { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 6px; }
        .label { font-weight: 600; color: #64748b; }
        .val { font-weight: 700; color: #0f172a; }
        @media print { body { padding: 0; } }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <div class="company">NOHADA TRADING PLC</div>
          <div class="sub">Customs Clearing, Shipping & Forwarding Agent — Addis Ababa, Ethiopia</div>
        </div>
        <div style="text-align: right;">
          <div style="font-size: 18px; font-weight: 800; color: #0284c7;">${job.fileRefNumber}</div>
          <div class="sub">Division: ${job.division || 'ABM'}</div>
        </div>
      </div>

      <div class="grid">
        <div class="card">
          <div class="card-title">1. CONSIGNEE & CLIENT DETAILS</div>
          <div class="row"><span class="label">Consignee Name:</span> <span class="val">${escapeHtml(consigneeName)}</span></div>
          <div class="row"><span class="label">Client Name:</span> <span class="val">${escapeHtml(clientName)}</span></div>
          <div class="row"><span class="label">TIN Number:</span> <span class="val">${escapeHtml(tin)}</span></div>
          <div class="row"><span class="label">Phone Number:</span> <span class="val">${escapeHtml(phone)}</span></div>
        </div>
        <div class="card">
          <div class="card-title">2. FILE & STAFF ASSIGNMENT</div>
          <div class="row"><span class="label">Company File Ref No:</span> <span class="val">${escapeHtml(job.fileRefNumber)}</span></div>
          <div class="row"><span class="label">Assigned Staff:</span> <span class="val">${escapeHtml(job.assignedStaff || '—')}</span></div>
          <div class="row"><span class="label">Mode of Operation:</span> <span class="val">${escapeHtml(job.modeOfOperation || 'Unimodal')}</span></div>
          <div class="row"><span class="label">Shipping Mark:</span> <span class="val">${escapeHtml(job.mark || 'CY/TO CY')}</span></div>
        </div>
        <div class="card">
          <div class="card-title">3. CUSTOMS & DRY PORT LOGISTICS</div>
          <div class="row"><span class="label">Operation Port:</span> <span class="val">${escapeHtml(job.operationPort || 'MOJ')}</span></div>
          <div class="row"><span class="label">Djibouti Agent:</span> <span class="val">${escapeHtml(job.djAgent || '—')}</span></div>
          <div class="row"><span class="label">Customs Dec No:</span> <span class="val">${escapeHtml(job.declaration?.decNumber || 'Pending Dec')}</span></div>
          <div class="row"><span class="label">Bill of Lading (B/L):</span> <span class="val">${escapeHtml(job.blNumber || 'PENDING')}</span></div>
        </div>
        <div class="card">
          <div class="card-title">4. INITIAL DEPOSIT & FINANCIALS</div>
          <div class="row"><span class="label">Initial Deposit:</span> <span class="val">${Number(job.initialDepositAmount || 0).toLocaleString()} ETB</span></div>
          <div class="row"><span class="label">Payment Type:</span> <span class="val">${escapeHtml(job.initialDepositType || 'Cash')}</span></div>
          <div class="row"><span class="label">Deposit Date:</span> <span class="val">${escapeHtml(job.initialDepositDate || job.openingDate || 'N/A')}</span></div>
          <div class="row"><span class="label">Net Balance:</span> <span class="val">${Number(job.netBalance || 0).toLocaleString()} ETB</span></div>
        </div>
      </div>

      <script>window.onload = function() { window.print(); };</script>
    </body>
    </html>
  `);
  win.document.close();
}

function viewReceiptImage(fileRef, url, e) {
  if (e) e.stopPropagation();
  const imgEl = document.getElementById('viewAttachmentImg');
  const titleEl = document.getElementById('viewAttachmentTitle');
  const modal = document.getElementById('modalViewAttachment');
  if (imgEl && titleEl && modal) {
    imgEl.src = url;
    titleEl.textContent = `Bank Receipt / Payment Screenshot (${fileRef})`;
    modal.classList.remove('hidden');
    refreshIcons();
  }
}

function openJobFullDetailsModal(jobId) {
  const job = (currentJobs || []).find(j => j.id === jobId || j.fileRefNumber === jobId);
  if (!job) {
    alert('Job file details not found.');
    return;
  }

  const titleEl = document.getElementById('fullJobDetailTitle');
  const subEl = document.getElementById('fullJobDetailSub');
  const contentEl = document.getElementById('fullJobDetailContent');
  const cockpitLinkEl = document.getElementById('fullJobCockpitLink');

  if (titleEl) titleEl.textContent = `Blue Job File Jacket — Full Summary`;
  if (subEl) subEl.textContent = `File Ref No: ${job.fileRefNumber} (${job.division || 'ABM'})`;

  const consigneeName = job.consignee?.name || job.consigneeName || 'N/A';
  const clientName = job.clientName || job.customerName || consigneeName;
  const tin = job.consignee?.tin || job.consigneeTin || 'N/A';
  const phone = job.consignee?.phone || job.consigneePhone || 'N/A';
  const address = job.consignee?.address || job.consigneeAddress || 'N/A';
  const rep = job.consignee?.customerRep || job.consigneeRep || 'N/A';
  const assignedStaff = job.assignedStaff || '—';
  const mode = job.modeOfOperation || 'Unimodal';
  const mark = job.mark || 'CY/TO CY';
  const port = job.operationPort || 'MOJ';
  const djAgent = job.djAgent || '—';
  const decNo = job.declaration?.decNumber || 'Pending Dec';
  const blNo = job.blNumber || 'PENDING';
  const openingDate = job.openingDate || 'N/A';

  const depositsList = job.deposits || [];
  const firstDep = depositsList.length > 0 ? depositsList[0] : null;
  const depAmt = Number(job.initialDepositAmount || firstDep?.amount || 0);
  const depType = job.initialDepositType || firstDep?.type || 'Cash';
  const depBank = job.initialDepositBank || firstDep?.bank || 'Bank of Abyssinia (BOA)';
  const depCategory = job.initialDepositCategory || firstDep?.category || (depType === 'CPO Guarantee' ? 'GUARANTEE_CPO' : 'OPERATIONAL_CASH');
  const depDate = job.initialDepositDate || firstDep?.date || openingDate;
  const depAttachment = firstDep?.attachment || job.initialDepositAttachment || null;

  const totalCash = Number(job.totalDeposits || job.operatingCash || 0);
  const totalExp = Number(job.totalExpenses || 0);
  const netBal = Number(job.netBalance || 0);

  if (contentEl) {
    contentEl.innerHTML = `
      <!-- Card 1: Consignee & Client Details -->
      <div class="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
        <div class="font-extrabold text-sm text-[#0284c7] flex items-center gap-2 border-b border-slate-200 pb-2">
          <i data-lucide="user-check" class="w-4 h-4"></i>
          <span>Consignee &amp; Client Details</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div><span class="font-bold text-slate-500 block">Consignee Name:</span> <span class="font-bold text-slate-900 text-sm">${escapeHtml(consigneeName)}</span></div>
          <div><span class="font-bold text-slate-500 block">Client Name:</span> <span class="font-bold text-sky-800 text-sm">${escapeHtml(clientName)}</span></div>
          <div><span class="font-bold text-slate-500 block">TIN Number:</span> <span class="font-mono font-bold text-slate-800">${escapeHtml(tin)}</span></div>
          <div><span class="font-bold text-slate-500 block">Phone Number:</span> <span class="font-mono text-slate-800">${escapeHtml(phone)}</span></div>
          <div><span class="font-bold text-slate-500 block">Client Address:</span> <span class="text-slate-800">${escapeHtml(address)}</span></div>
          <div><span class="font-bold text-slate-500 block">Customer Representative:</span> <span class="text-slate-800">${escapeHtml(rep)}</span></div>
        </div>
      </div>

      <!-- Card 2: File & Assignment Details -->
      <div class="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
        <div class="font-extrabold text-sm text-[#0284c7] flex items-center gap-2 border-b border-slate-200 pb-2">
          <i data-lucide="folder-check" class="w-4 h-4"></i>
          <span>File &amp; Staff Assignment</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div><span class="font-bold text-slate-500 block">Company File Ref No:</span> <span class="font-mono font-extrabold text-sky-800 text-sm">${escapeHtml(job.fileRefNumber)}</span></div>
          <div><span class="font-bold text-slate-500 block">Division / Prefix:</span> <span class="font-bold text-purple-800 bg-purple-100 px-2 py-0.5 rounded text-xs">${escapeHtml(job.division || 'ABM')}</span></div>
          <div><span class="font-bold text-slate-500 block">Assigned Staff:</span> <span class="font-bold text-slate-900 bg-sky-100 text-sky-900 px-2 py-0.5 rounded text-xs">${escapeHtml(assignedStaff)}</span></div>
          <div><span class="font-bold text-slate-500 block">Mode of Operation:</span> <span class="font-bold text-indigo-800 bg-indigo-100 px-2 py-0.5 rounded text-xs">${escapeHtml(mode)}</span></div>
          <div><span class="font-bold text-slate-500 block">Mark (የዕቃ ምልክት):</span> <span class="font-mono text-slate-800 font-bold">${escapeHtml(mark)}</span></div>
          <div><span class="font-bold text-slate-500 block">Opening Date:</span> <span class="text-slate-800 font-semibold">${escapeHtml(openingDate)}</span></div>
        </div>
      </div>

      <!-- Card 3: Customs & Logistics -->
      <div class="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
        <div class="font-extrabold text-sm text-[#0284c7] flex items-center gap-2 border-b border-slate-200 pb-2">
          <i data-lucide="truck" class="w-4 h-4"></i>
          <span>Customs &amp; Dry Port Details</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div><span class="font-bold text-slate-500 block">Operation Port:</span> <span class="font-bold text-slate-900 bg-slate-200 px-2 py-0.5 rounded text-xs">${escapeHtml(port)}</span></div>
          <div><span class="font-bold text-slate-500 block">Djibouti Agent:</span> <span class="font-semibold text-slate-800">${escapeHtml(djAgent)}</span></div>
          <div><span class="font-bold text-slate-500 block">Customs Dec No:</span> <span class="font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded text-xs">${escapeHtml(decNo)}</span></div>
          <div><span class="font-bold text-slate-500 block">Bill of Lading (B/L):</span> <span class="font-mono text-slate-800">${escapeHtml(blNo)}</span></div>
          <div><span class="font-bold text-slate-500 block">Primary Container:</span> <span class="font-mono text-slate-800">${escapeHtml(job.containerNumber || 'PENDING')}</span></div>
          <div><span class="font-bold text-slate-500 block">Status:</span> <span class="font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded text-xs">${escapeHtml(job.status || 'In Transit')}</span></div>
        </div>
      </div>

      <!-- Card 4: Initial Deposit Details -->
      <div class="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
        <div class="font-extrabold text-sm text-[#0284c7] flex items-center gap-2 border-b border-slate-200 pb-2">
          <i data-lucide="shield-check" class="w-4 h-4"></i>
          <span>Initial Deposit Information</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div><span class="font-bold text-slate-500 block">Deposit Amount:</span> <span class="font-extrabold text-emerald-700 text-sm">${depAmt > 0 ? depAmt.toLocaleString() + ' ETB' : 'No Deposit Registered'}</span></div>
          <div><span class="font-bold text-slate-500 block">Payment Type:</span> <span class="font-bold text-slate-800">${escapeHtml(depType)}</span></div>
          <div><span class="font-bold text-slate-500 block">Deposit Date:</span> <span class="text-slate-800">${escapeHtml(depDate || 'N/A')}</span></div>
          <div><span class="font-bold text-slate-500 block">Bank Account:</span> <span class="text-slate-800 font-semibold">${escapeHtml(depBank)}</span></div>
          <div><span class="font-bold text-slate-500 block">Deposit Category:</span> <span class="text-slate-800">${escapeHtml(depCategory)}</span></div>
          <div>
            <span class="font-bold text-slate-500 block mb-1">Bank Receipt Screenshot:</span>
            ${depAttachment ? `
              <div class="flex items-center gap-2">
                <img src="${escapeHtml(depAttachment.url || depAttachment)}" alt="Receipt" class="w-12 h-12 object-cover rounded border border-slate-300 cursor-pointer" onclick="viewReceiptImage('${escapeHtml(job.fileRefNumber)}', '${escapeHtml(depAttachment.url || depAttachment)}')">
                <button type="button" onclick="viewReceiptImage('${escapeHtml(job.fileRefNumber)}', '${escapeHtml(depAttachment.url || depAttachment)}')" class="text-xs font-bold text-sky-700 hover:underline">
                  View Full Screenshot 🔍
                </button>
              </div>
            ` : '<span class="text-slate-400 font-normal">No attachment uploaded</span>'}
          </div>
        </div>
      </div>
    `;
  }

  if (cockpitLinkEl) {
    cockpitLinkEl.innerHTML = `
      <button onclick="closeModal('modalJobFullDetails'); loadJobCockpit('${job.id}');" class="bg-[#0284c7] hover:bg-[#0369a1] text-white px-5 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-sm transition">
        <i data-lucide="eye" class="w-4 h-4"></i>
        <span>Open Master Cockpit (${escapeHtml(job.fileRefNumber)})</span>
      </button>
    `;
  }

  openModal('modalJobFullDetails');
}

async function submitNewJobFile() {
  const consigneeName = document.getElementById('newJobConsigneeInput').value.trim();
  const blNumber = document.getElementById('newJobBlInput').value.trim();
  const fileRefNumber = document.getElementById('newJobRefInput').value.trim();
  const consigneeTin = document.getElementById('newJobTinInput').value.trim();
  const consigneePhone = document.getElementById('newJobPhoneInput').value.trim();
  const assignedStaff = document.getElementById('newJobStaffInput').value;
  const operationPort = document.getElementById('newJobPortInput').value;
  const containerNumber = document.getElementById('newJobContainerInput').value.trim();
  const containerType = document.getElementById('newJobContainerTypeInput').value;
  const initialDepositAmount = document.getElementById('newJobDepositAmountInput').value;
  const initialDepositBank = document.getElementById('newJobDepositBankInput').value;
  const initialDepositType = document.getElementById('newJobDepositTypeInput').value;

  if (!consigneeName || !blNumber) {
    alert('Please enter both Consignee Name and Bill of Lading Number.');
    return;
  }

  try {
    const res = await fetch('/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileRefNumber,
        consigneeName,
        consigneeTin,
        consigneePhone,
        blNumber,
        operationPort,
        assignedStaff,
        containerNumber,
        containerType,
        initialDepositAmount,
        initialDepositBank,
        initialDepositType
      })
    });

    if (res.ok) {
      const data = await res.json();
      closeModal('modalNewJob');
      alert(`✅ New Blue File Jacket (${data.job.fileRefNumber}) opened successfully!`);
      await loadDashboardData();
      await loadJobCockpit(data.job.id);
    } else {
      const err = await res.json();
      alert(`Error: ${err.error || 'Failed to open job file'}`);
    }
  } catch (err) {
    console.error('Error opening new job file:', err);
  }
}

async function toggleDocumentStatus(docCode) {
  if (!activeCockpitJob) return;
  const doc = (activeCockpitJob.documents || []).find(d => d.code === docCode);
  if (doc && doc.status !== 'verified' && !doc.attachment?.dataUrl) {
    const ok = confirm(`No document image/file is attached for "${doc.name}".\n\nVerify anyway without uploading a file?`);
    if (!ok) return;
  }

  try {
    const res = await fetch(`/api/jobs/${activeCockpitJob.id}/document`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ docCode })
    });

    if (res.ok) {
      await loadJobCockpit(activeCockpitJob.id);
      switchCockpitTab('documents');
    }
  } catch (err) {
    console.error('Error toggling document status:', err);
  }
}

async function deleteJob(jobId) {
  if (!confirm('Are you sure you want to delete this job file?')) return;

  try {
    const res = await fetch(`/api/jobs/${jobId}`, {
      method: 'DELETE'
    });

    if (res.ok) {
      alert('Job file deleted successfully.');
      await loadDashboardData();
      switchView('dashboard');
    }
  } catch (err) {
    console.error('Error deleting job:', err);
  }
}

function openQuickSearchModal() {
  switchView('jobs');
  setTimeout(() => {
    const field = document.getElementById('filterConsignee');
    if (field) field.focus();
  }, 100);
}

function exportTableToCSV() {
  let csv = 'File Ref,Consignee,B/L Number,Container,Port,Staff,Status,CPO Status,Net Balance (ETB)\n';
  currentJobs.forEach(j => {
    csv += `"${j.fileRefNumber}","${j.consignee?.name || ''}","${j.blNumber}","${j.containerNumber}","${j.operationPort}","${j.assignedStaff || ''}","${j.status}","${j.cpoStatus}","${j.netBalance || 0}"\n`;
  });
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.setAttribute('download', 'Nohada_Jobs_CPO_Ledger.csv');
  a.click();
}

// -----------------------------------------------------------------------------
// 11. NEW JOB FILE - FULL PAGE FORM
// -----------------------------------------------------------------------------
function toggleOtherInput(selectEl, inputId) {
  const input = document.getElementById(inputId);
  if (!input) return;
  if (selectEl.value === 'Other') {
    input.classList.remove('hidden');
    input.focus();
  } else {
    input.classList.add('hidden');
    input.value = '';
  }
}

function togglePortOther(show) {
  const input = document.getElementById('njPortOther');
  if (!input) return;
  if (show) {
    input.classList.remove('hidden');
    input.focus();
  } else {
    input.classList.add('hidden');
    input.value = '';
  }
}

function searchReturningClients(query) {
  const box = document.getElementById('njClientSuggestions');
  if (!box) return;
  const q = (query || '').trim().toLowerCase();
  if (q.length < 2 || !Array.isArray(currentJobs) || currentJobs.length === 0) {
    box.classList.add('hidden');
    return;
  }

  const seen = new Map();
  currentJobs.forEach(j => {
    const name = (j.consignee?.name || '').trim();
    const tin = (j.consignee?.tin || '').trim();
    if (!name) return;
    const key = `${name.toUpperCase()}|${tin}`;
    if (!seen.has(key) && (name.toLowerCase().includes(q) || tin.toLowerCase().includes(q))) {
      seen.set(key, {
        name,
        tin,
        phone: j.consignee?.phone || '',
        address: j.consignee?.address || '',
        rep: j.consignee?.customerRep || j.customerName || ''
      });
    }
  });

  const matches = Array.from(seen.values()).slice(0, 6);
  if (matches.length === 0) {
    box.classList.add('hidden');
    return;
  }

  box.innerHTML = matches.map((c, idx) => `
    <button type="button" onclick='selectReturningClient(${JSON.stringify(c).replace(/'/g, "&#39;")})' class="w-full text-left px-3 py-2 hover:bg-sky-50 border-b border-slate-100 last:border-0 flex items-center justify-between gap-2 cursor-pointer">
      <div>
        <div class="font-bold text-slate-900">${c.name}</div>
        <div class="text-[10px] text-slate-500">TIN: ${c.tin || '—'} · Phone: ${c.phone || '—'}</div>
      </div>
      <span class="text-[10px] font-bold text-sky-600 bg-sky-50 px-2 py-0.5 rounded">Returning Client ➔</span>
    </button>
  `).join('');
  box.classList.remove('hidden');
}

function selectReturningClient(client) {
  if (!client) return;
  document.getElementById('njConsignee').value = client.name || '';
  if (client.tin) document.getElementById('njTin').value = client.tin;
  if (client.phone) document.getElementById('njPhone').value = client.phone;
  if (client.address) document.getElementById('njAddress').value = client.address;
  if (client.rep) document.getElementById('njRep').value = client.rep;
  const box = document.getElementById('njClientSuggestions');
  if (box) box.classList.add('hidden');
}

let selectedStaffSet = new Set();

const ALL_STAFF_LIST = [];

function renderStaffDropdown(query = '') {
  const menu = document.getElementById('njStaffDropdownMenu');
  if (!menu) return;
  const q = query.toLowerCase().trim();

  const staffSource = (Array.isArray(systemUsersData) && systemUsersData.length > 0)
    ? systemUsersData.map(u => ({ name: u.displayName || u.username, display: u.displayName || u.username, role: u.role || 'STAFF' }))
    : ALL_STAFF_LIST;

  const filtered = staffSource.filter(s =>
    !q || s.name.toLowerCase().includes(q) || s.role.toLowerCase().includes(q)
  );

  if (filtered.length === 0) {
    menu.innerHTML = `<div class="p-3 text-slate-400 text-center font-semibold text-xs">No matching staff found</div>`;
    return;
  }

  menu.innerHTML = filtered.map(s => {
    const isSelected = selectedStaffSet.has(s.name);
    return `
      <div onclick="toggleStaffSelection('${escapeHtml(s.name)}', event)" class="p-2.5 hover:bg-sky-50 flex items-center justify-between cursor-pointer transition ${isSelected ? 'bg-sky-50/80 font-bold' : ''}">
        <div>
          <div class="font-bold text-slate-800 text-xs">${escapeHtml(s.display || s.name)}</div>
          <div class="text-[11px] text-slate-500">${escapeHtml(s.role)}</div>
        </div>
        <div class="w-5 h-5 rounded-md border flex items-center justify-center transition ${isSelected ? 'bg-sky-600 border-sky-600 text-white font-extrabold' : 'border-slate-300 bg-white'}">
          ${isSelected ? '✓' : ''}
        </div>
      </div>
    `;
  }).join('');
}

function renderSelectedStaffChips() {
  const chipsContainer = document.getElementById('njSelectedStaffChips');
  const badge = document.getElementById('njStaffCountBadge');
  const trigger = document.getElementById('njStaffDropdownTrigger');

  if (chipsContainer) {
    chipsContainer.innerHTML = Array.from(selectedStaffSet).map(s => `
      <span class="inline-flex items-center gap-1 bg-sky-100 border border-sky-300 text-sky-800 text-[11px] font-semibold px-2.5 py-1 rounded-lg shadow-xs">
        ${escapeHtml(s)}
        <button type="button" onclick="removeStaffSelection('${escapeHtml(s)}', event)" class="hover:text-red-600 font-bold ml-0.5 text-xs cursor-pointer">×</button>
      </span>
    `).join('');
  }

  if (badge) {
    const count = selectedStaffSet.size;
    if (count > 0) {
      badge.textContent = `${count} Selected`;
      badge.className = 'text-[10px] font-bold text-sky-700 bg-sky-100 px-2 py-0.5 rounded-full';
      if (trigger) clearFieldInvalid(trigger);
    } else {
      badge.textContent = 'None Selected (Required *)';
      badge.className = 'text-[10px] font-bold text-rose-600 bg-rose-100 px-2 py-0.5 rounded-full';
    }
  }
}

function openStaffDropdown() {
  const menu = document.getElementById('njStaffDropdownMenu');
  if (menu) {
    menu.classList.remove('hidden');
    const input = document.getElementById('njStaffSearchInput');
    renderStaffDropdown(input?.value || '');
  }
}

function toggleStaffDropdown(e) {
  if (e) e.stopPropagation();
  const menu = document.getElementById('njStaffDropdownMenu');
  if (!menu) return;
  if (menu.classList.contains('hidden')) {
    openStaffDropdown();
  } else {
    menu.classList.add('hidden');
  }
}

function filterStaffDropdown(query) {
  openStaffDropdown();
  renderStaffDropdown(query);
}

function toggleStaffSelection(staffName, e) {
  if (e) e.stopPropagation();
  if (selectedStaffSet.has(staffName)) {
    selectedStaffSet.delete(staffName);
  } else {
    selectedStaffSet.add(staffName);
  }
  renderStaffDropdown(document.getElementById('njStaffSearchInput')?.value || '');
  renderSelectedStaffChips();
}

function removeStaffSelection(staffName, e) {
  if (e) e.stopPropagation();
  selectedStaffSet.delete(staffName);
  renderStaffDropdown(document.getElementById('njStaffSearchInput')?.value || '');
  renderSelectedStaffChips();
}

// Close staff dropdown when clicking outside
document.addEventListener('click', (e) => {
  const wrapper = document.getElementById('njStaffFieldWrapper');
  const menu = document.getElementById('njStaffDropdownMenu');
  if (wrapper && menu && !wrapper.contains(e.target)) {
    menu.classList.add('hidden');
  }
});

// Initial load render of selected staff chips
document.addEventListener('DOMContentLoaded', () => {
  renderSelectedStaffChips();
});

function validateRequiredField(el, message) {
  if (!el) return;
  const val = (el.value || '').trim();
  if (!val) {
    markFieldInvalid(el, message || 'This field is required *');
  } else {
    clearFieldInvalid(el);
  }
}

function clearFieldInvalid(el) {
  if (!el) return;
  el.classList.remove('border-rose-500', 'bg-rose-50', 'ring-2', 'ring-rose-300');
  const errEl = el.parentElement?.querySelector('.nj-field-err');
  if (errEl) errEl.remove();
}

function markFieldInvalid(el, message) {
  if (!el) return;
  el.classList.add('border-rose-500', 'bg-rose-50', 'ring-2', 'ring-rose-300');
  let errEl = el.parentElement?.querySelector('.nj-field-err');
  if (!errEl && el.parentElement) {
    errEl = document.createElement('p');
    errEl.className = 'nj-field-err text-[11px] font-bold text-rose-600 mt-1';
    el.parentElement.appendChild(errEl);
  }
  if (errEl) errEl.textContent = message || 'This field is required';
}

function clearNewJobValidation() {
  document.querySelectorAll('#view-newjob .nj-field-err').forEach(e => e.remove());
  document.querySelectorAll('#view-newjob input, #view-newjob select, #view-newjob #njStaffMultiContainer').forEach(el => {
    el.classList.remove('border-rose-500', 'bg-rose-50', 'ring-2', 'ring-rose-300');
  });
}

function addExtraContainerRow() {
  const list = document.getElementById('njExtraContainersList');
  if (!list) return;
  const row = document.createElement('div');
  row.className = 'nj-extra-ctr-row grid grid-cols-1 sm:grid-cols-4 gap-2 items-center bg-slate-50 p-2.5 rounded-lg border border-slate-200';
  row.innerHTML = `
    <input type="text" placeholder="Container No (e.g. CMAU2574342)" class="nj-ctr-num border border-slate-300 rounded px-2.5 py-1.5 text-xs font-mono bg-white focus:outline-none focus:ring-1 focus:ring-sky-500">
    <select class="nj-ctr-type border border-slate-300 rounded px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-sky-500">
      <option value="20GP">20GP (20 Foot)</option>
      <option value="42GP">42GP (40' High Cube)</option>
      <option value="1*20' GP">1×20' GP</option>
      <option value="1*40' HQ">1×40' HQ</option>
    </select>
    <input type="text" placeholder="Seal No (e.g. J1978036)" class="nj-ctr-seal border border-slate-300 rounded px-2.5 py-1.5 text-xs font-mono bg-white focus:outline-none focus:ring-1 focus:ring-sky-500">
    <button type="button" onclick="removeExtraContainerRow(this)" class="text-xs font-bold text-rose-600 hover:text-rose-800 hover:bg-rose-50 px-2.5 py-1.5 rounded border border-rose-200 transition">Remove</button>
  `;
  list.appendChild(row);
}

function removeExtraContainerRow(btn) {
  const row = btn.closest('.nj-extra-ctr-row');
  if (row) row.remove();
}

function autoCalcNewJobTillDate() {
  const arrVal = document.getElementById('njArrivalDate')?.value;
  const freeVal = Number(document.getElementById('njFreeDays')?.value);
  const effectiveFree = isNaN(freeVal) || document.getElementById('njFreeDays')?.value === '' ? 10 : freeVal;
  const tillEl = document.getElementById('njTillDate');
  if (arrVal && tillEl) {
    const d = new Date(arrVal);
    if (!isNaN(d.getTime())) {
      d.setDate(d.getDate() + effectiveFree);
      tillEl.value = d.toISOString().split('T')[0];
    }
  }
  if (typeof updateShipmentDemurragePreview === 'function') updateShipmentDemurragePreview();
}

// =============================================================================
// MODULE 1: RECEPTION DESK & 10-POINT CUSTOMS DOCUMENT CHECKLIST
// =============================================================================

let receptionEntries = [];
let activeReceptionEntry = null;

const CHECKLIST_DOC_NAMES = [
  { code: "DOC_INV", name: "1. Commercial Invoice", required: true },
  { code: "DOC_PKG", name: "2. Packing List", required: true },
  { code: "DOC_BOL", name: "3. Bill of Lading (BL / AWB)", required: true },
  { code: "DOC_BANK", name: "4. Bank Import Permit & FX Approval", required: true },
  { code: "DOC_COO", name: "5. Certificate of Origin (COO)", required: true },
  { code: "DOC_DEC", name: "6. Customs Duty & Tax Declaration", required: true },
  { code: "DOC_TIN", name: "7. TIN & Business License Copy", required: true },
  { code: "DOC_INS", name: "8. Insurance Certificate", required: true },
  { code: "DOC_QUAL", name: "9. Quality / Inspection Cert (ECA/SONCAP)", required: false },
  { code: "DOC_AUTH", name: "10. Authorization & Support Letter", required: true }
];

async function loadReceptionView() {
  try {
    const res = await fetch('/api/reception');
    receptionEntries = await res.json();
    renderReceptionTable(receptionEntries);
    renderReceptionOverview(receptionEntries);
  } catch (err) {
    console.error('Failed to load reception entries:', err);
  }
}

function renderReceptionOverview(entries) {
  const tbody = document.getElementById('recOverviewTableBody');
  if (!tbody) return;

  const recent = entries.slice(0, 5);
  if (recent.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="text-center py-6 text-slate-400">No client registrations yet. Click "+ Register New Client" to start.</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = recent.map(entry => {
    const docs = entry.documents || [];
    const uploadedCount = docs.filter(d => (d.status || '').toUpperCase() === 'UPLOADED' || (d.fileUrl && d.fileUrl.trim().length > 0)).length;

    let statusPill = `<span class="px-2 py-0.5 rounded font-bold text-[10px] bg-amber-100 text-amber-800 uppercase">Pending</span>`;
    if ((entry.status || '').toLowerCase() === 'approved') {
      statusPill = `<span class="px-2 py-0.5 rounded font-bold text-[10px] bg-emerald-100 text-emerald-800 uppercase">Approved</span>`;
    } else if ((entry.status || '').toLowerCase() === 'rejected') {
      statusPill = `<span class="px-2 py-0.5 rounded font-bold text-[10px] bg-rose-100 text-rose-800 uppercase">Rejected</span>`;
    }

    return `
      <tr class="hover:bg-slate-50 transition border-b border-slate-100">
        <td class="py-2.5 px-3 font-bold font-mono text-slate-900">${entry.bookingRef || entry.id}</td>
        <td class="py-2.5 px-3 font-bold text-slate-900">${escapeHtml(entry.fullName || '-')}</td>
        <td class="py-2.5 px-3 font-bold text-[#0284c7]">${escapeHtml(entry.phone || '-')}</td>
        <td class="py-2.5 px-3 text-center font-bold text-slate-700">${uploadedCount}/10 Docs</td>
        <td class="py-2.5 px-3 text-center">${statusPill}</td>
      </tr>
    `;
  }).join('');
}

function loadNewReceptionForm() {
  const container = document.getElementById('recFullPageDocsContainer');
  if (container) {
    container.innerHTML = CHECKLIST_DOC_NAMES.map(doc => `
      <div class="bg-white border border-slate-200 rounded-xl p-3 flex flex-col justify-between space-y-2">
        <div>
          <span class="font-bold text-slate-900 text-xs block">${doc.name} ${doc.required ? '<span class="text-rose-500 font-bold">*</span>' : ''}</span>
          <span class="text-[10px] text-slate-400">Accepted: PDF, PNG, JPG (Max 10MB)</span>
        </div>
        <input type="file" id="fullDocFile_${doc.code}" accept=".pdf,.jpg,.jpeg,.png" class="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-bold file:bg-sky-50 file:text-[#0284c7] hover:file:bg-sky-100">
      </div>
    `).join('');
  }
}

async function submitFullPageReceptionEntry() {
  const fullName = document.getElementById('recFullPageFullName')?.value || '';
  const companyName = document.getElementById('recFullPageCompany')?.value || '';
  const phone = document.getElementById('recFullPagePhone')?.value || '';
  const address = document.getElementById('recFullPageAddress')?.value || '';
  const cargoType = document.getElementById('recFullPageCargoType')?.value || '';
  const declarationNo = document.getElementById('recFullPageRefNo')?.value || '';

  if (!fullName || !phone || !address) {
    alert('Please enter Full Name, Phone Number, and Address.');
    return;
  }

  const readPromises = [];
  CHECKLIST_DOC_NAMES.forEach(doc => {
    const fileInp = document.getElementById(`fullDocFile_${doc.code}`);
    if (fileInp && fileInp.files && fileInp.files[0]) {
      const file = fileInp.files[0];
      const p = new Promise(resolve => {
        const reader = new FileReader();
        reader.onload = e => resolve({
          code: doc.code,
          fileName: file.name,
          fileUrl: e.target.result
        });
        reader.readAsDataURL(file);
      });
      readPromises.push(p);
    }
  });

  const uploadedDocs = await Promise.all(readPromises);

  try {
    const res = await fetch('/api/reception', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName,
        companyName,
        phone,
        address,
        cargoType,
        declarationNo,
        source: 'RECEPTION_DESK',
        uploadedDocs
      })
    });
    const data = await res.json();
    if (data.success) {
      alert(`Reception Entry Registered Successfully: ${data.entry.bookingRef}`);
      switchView('rec-files');
    } else {
      alert(data.error || 'Failed to create entry');
    }
  } catch (err) {
    alert('Error creating reception entry: ' + err.message);
  }
}

function renderReceptionTable(entries) {
  const tbody = document.getElementById('receptionTableBody');
  if (!tbody) return;

  const total = entries.length;
  const pending = entries.filter(e => (e.status || '').toLowerCase() === 'pending').length;
  const approved = entries.filter(e => (e.status || '').toLowerCase() === 'approved').length;
  const rejected = entries.filter(e => (e.status || '').toLowerCase() === 'rejected').length;

  const statTotal = document.getElementById('recStatTotal');
  const statPending = document.getElementById('recStatPending');
  const statApproved = document.getElementById('recStatApproved');
  const statRejected = document.getElementById('recStatRejected');
  const statClients = document.getElementById('recStatClients');

  if (statTotal) statTotal.textContent = total;
  if (statPending) statPending.textContent = pending;
  if (statApproved) statApproved.textContent = approved;
  if (statRejected) statRejected.textContent = rejected;
  if (statClients) {
    const uniqueClients = new Set(entries.map(e => (e.phone || e.fullName || '').trim()).filter(Boolean));
    statClients.textContent = uniqueClients.size || total;
  }

  if (entries.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="text-center py-8 text-slate-400">
          <i data-lucide="inbox" class="w-8 h-8 mx-auto mb-2 opacity-50"></i>
          <p class="font-semibold">No reception bookings found</p>
          <p class="text-[11px] mt-1">Click "+ New Reception Entry" to register a client order</p>
        </td>
      </tr>
    `;
    refreshIcons();
    return;
  }

  tbody.innerHTML = entries.map(entry => {
    const docs = entry.documents || [];
    const uploadedCount = docs.filter(d => (d.status || '').toUpperCase() === 'UPLOADED' || (d.fileUrl && d.fileUrl.trim().length > 0)).length;
    const totalCount = 10;
    const percent = Math.round((uploadedCount / totalCount) * 100);

    let statusPill = `<span class="px-2 py-0.5 rounded-md font-bold text-[10px] bg-amber-100 text-amber-800 uppercase">Pending</span>`;
    if ((entry.status || '').toLowerCase() === 'approved') {
      statusPill = `<span class="px-2 py-0.5 rounded-md font-bold text-[10px] bg-emerald-100 text-emerald-800 uppercase">Approved</span>`;
    } else if ((entry.status || '').toLowerCase() === 'rejected') {
      statusPill = `<span class="px-2 py-0.5 rounded-md font-bold text-[10px] bg-rose-100 text-rose-800 uppercase">Rejected</span>`;
    }

    const createdDate = entry.createdAt ? new Date(entry.createdAt).toLocaleDateString() : '—';

    return `
      <tr class="hover:bg-slate-50 transition border-b border-slate-100">
        <td class="py-3 px-4">
          <div class="font-bold text-slate-900 font-mono">${entry.bookingRef || entry.id}</div>
          <div class="text-[10px] text-slate-400 font-medium">${createdDate}</div>
        </td>
        <td class="py-3 px-4">
          <div class="font-bold text-slate-900">${escapeHtml(entry.fullName || '-')}</div>
          <div class="text-[10px] text-slate-400">${entry.source === 'CLIENT_PORTAL' ? '🌐 Public Online Portal' : '🏢 Reception Desk'}</div>
        </td>
        <td class="py-3 px-4 font-semibold text-slate-700">
          ${escapeHtml(entry.companyName || '— Optional —')}
        </td>
        <td class="py-3 px-4">
          <div class="font-bold text-[#0284c7]">${escapeHtml(entry.phone || '-')}</div>
          <div class="text-[10px] text-slate-500 truncate max-w-[160px]">${escapeHtml(entry.address || '-')}</div>
        </td>
        <td class="py-3 px-4 font-medium text-slate-700">
          ${escapeHtml(entry.cargoType || 'Customs Clearing')}
        </td>
        <td class="py-3 px-4 text-center">
          <div class="flex flex-col items-center">
            <span class="font-bold text-[11px] ${uploadedCount === 10 ? 'text-emerald-600' : 'text-slate-700'}">${uploadedCount}/${totalCount} Docs</span>
            <div class="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden mt-1">
              <div class="h-full ${uploadedCount === 10 ? 'bg-emerald-500' : 'bg-[#0284c7]'}" style="width: ${percent}%"></div>
            </div>
          </div>
        </td>
        <td class="py-3 px-4 text-center">
          ${statusPill}
        </td>
        <td class="py-3 px-4 text-right">
          <div class="flex items-center justify-end gap-1.5">
            <button onclick="openReceptionDetails('${entry.id}')" class="px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0284c7] font-bold text-xs flex items-center gap-1.5 transition cursor-pointer border border-sky-200 shadow-2xs" title="View 10-Point Checklist">
              <i data-lucide="eye" class="w-3.5 h-3.5"></i>
              <span>10 Docs</span>
            </button>
            <button onclick="openLinkJobModal('${entry.id}')" class="px-2.5 py-1.5 rounded-lg ${entry.convertedFileRef ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300'} font-bold text-xs flex items-center gap-1 transition cursor-pointer shadow-2xs" title="Connect / Link to Blue Job File">
              <i data-lucide="link" class="w-3.5 h-3.5"></i>
              <span>${entry.convertedFileRef ? escapeHtml(entry.convertedFileRef) : 'Link Job File'}</span>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  refreshIcons();
}

async function openLinkJobModal(id) {
  const entry = findReceptionEntry(id);
  if (!entry) return;

  document.getElementById('linkReceptionEntryId').value = entry.id;
  document.getElementById('linkClientName').textContent = entry.fullName || '-';
  document.getElementById('linkRefBadge').textContent = entry.bookingRef || entry.id;
  document.getElementById('linkClientDetails').textContent = `Phone: ${entry.phone || '-'} • Cargo: ${entry.cargoType || 'Customs Clearing'}`;

  // Fetch jobs if currentJobs is empty
  if (!currentJobs || currentJobs.length === 0) {
    try {
      const res = await fetch('/api/jobs');
      if (res.ok) {
        currentJobs = await res.json();
      }
    } catch (e) {}
  }

  const selectEl = document.getElementById('linkJobFileSelect');
  const customInp = document.getElementById('linkJobFileCustomInp');

  if (selectEl) {
    const jobs = currentJobs || [];
    let options = `<option value="">— Select from active Job Files —</option>`;
    if (jobs.length > 0) {
      options += jobs.map(j => {
        const ref = j.fileRefNumber || j.id;
        const isSelected = entry.convertedFileRef && (entry.convertedFileRef === ref);
        return `<option value="${escapeHtml(ref)}" ${isSelected ? 'selected' : ''}>${escapeHtml(ref)} — ${escapeHtml(j.consignee?.name || 'Client')} (${j.operationPort || 'MOJ'})</option>`;
      }).join('');
    }
    options += `<option value="CUSTOM">— Type Custom File Ref No. below —</option>`;
    selectEl.innerHTML = options;

    if (entry.convertedFileRef) {
      const existsInOptions = Array.from(selectEl.options).some(o => o.value === entry.convertedFileRef);
      if (existsInOptions) {
        selectEl.value = entry.convertedFileRef;
      } else {
        selectEl.value = 'CUSTOM';
        if (customInp) customInp.value = entry.convertedFileRef;
      }
    }
  }

  toggleLinkJobCustomInp(selectEl?.value);
  openModal('modalLinkJobFile');
}

function toggleLinkJobCustomInp(val) {
  const customInp = document.getElementById('linkJobFileCustomInp');
  if (customInp) {
    if (val === 'CUSTOM') {
      customInp.classList.remove('hidden');
      customInp.focus();
    } else {
      customInp.classList.add('hidden');
    }
  }
}

async function submitLinkJobFile() {
  const entryId = document.getElementById('linkReceptionEntryId')?.value;
  const selectVal = document.getElementById('linkJobFileSelect')?.value;
  const customVal = document.getElementById('linkJobFileCustomInp')?.value.trim();

  let jobFileRef = selectVal === 'CUSTOM' ? customVal : selectVal;
  if (!jobFileRef && customVal) jobFileRef = customVal;

  if (!entryId || !jobFileRef) {
    showToast('Please select or type an active Job File Ref No.', 'warning');
    return;
  }

  const safeId = (entryId || '').replace(/\//g, '-');

  try {
    const res = await fetch(`/api/reception/${safeId}/link-job`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobFileRef })
    });
    const data = await res.json();
    if (data.success) {
      closeModal('modalLinkJobFile');
      await loadReceptionView();
      await loadJobsTable();
      showToast(`Connected Reception Booking to Job File ${jobFileRef}! 10 Docs live in Cockpit.`, 'success');
    } else {
      showToast(data.error || 'Failed to link Job File', 'error');
    }
  } catch (err) {
    showToast('Error linking Job File: ' + err.message, 'error');
  }
}

function filterReceptionTable() {
  const search = (document.getElementById('recSearchInput')?.value || '').toLowerCase();
  const statusFilter = document.getElementById('recStatusFilter')?.value || 'ALL';
  const docFilter = document.getElementById('recDocFilter')?.value || 'ALL';

  let filtered = receptionEntries.filter(entry => {
    const qMatch = !search ||
      (entry.fullName || '').toLowerCase().includes(search) ||
      (entry.companyName || '').toLowerCase().includes(search) ||
      (entry.phone || '').toLowerCase().includes(search) ||
      (entry.bookingRef || '').toLowerCase().includes(search) ||
      (entry.address || '').toLowerCase().includes(search);

    const sMatch = statusFilter === 'ALL' || (entry.status || '').toLowerCase() === statusFilter.toLowerCase();

    const docs = entry.documents || [];
    const uploaded = docs.filter(d => d.status === 'UPLOADED' || d.fileUrl).length;
    const dMatch = docFilter === 'ALL' ||
      (docFilter === 'COMPLETE' && uploaded === 10) ||
      (docFilter === 'INCOMPLETE' && uploaded < 10);

    return qMatch && sMatch && dMatch;
  });

  renderReceptionTable(filtered);
}

function openClientReservationModal() {
  const container = document.getElementById('resDocsContainer');
  if (container) {
    container.innerHTML = CHECKLIST_DOC_NAMES.map(doc => `
      <div class="bg-white border border-slate-200 rounded-lg p-2 flex items-center justify-between gap-2">
        <div class="truncate">
          <span class="font-bold text-slate-800 block truncate">${doc.name} ${doc.required ? '<span class="text-rose-500">*</span>' : ''}</span>
          <span class="text-[10px] text-slate-400">PDF, JPG, PNG</span>
        </div>
        <input type="file" id="resDocFile_${doc.code}" accept=".pdf,.jpg,.jpeg,.png" class="w-36 text-[10px] text-slate-500 file:mr-1 file:py-0.5 file:px-1.5 file:rounded file:border-0 file:text-[10px] file:font-bold file:bg-sky-50 file:text-sky-700">
      </div>
    `).join('');
  }
  openModal('modalClientReservation');
}

async function submitClientReservation() {
  const fullName = document.getElementById('resInputFullName')?.value || '';
  const companyName = document.getElementById('resInputCompany')?.value || '';
  const phone = document.getElementById('resInputPhone')?.value || '';
  const address = document.getElementById('resInputAddress')?.value || '';

  if (!fullName || !phone || !address) {
    alert('Please fill in your Full Name, Phone Number, and Address.');
    return;
  }

  const readPromises = [];
  CHECKLIST_DOC_NAMES.forEach(doc => {
    const fileInp = document.getElementById(`resDocFile_${doc.code}`);
    if (fileInp && fileInp.files && fileInp.files[0]) {
      const file = fileInp.files[0];
      const p = new Promise(resolve => {
        const reader = new FileReader();
        reader.onload = e => resolve({
          code: doc.code,
          fileName: file.name,
          fileUrl: e.target.result
        });
        reader.readAsDataURL(file);
      });
      readPromises.push(p);
    }
  });

  const uploadedDocs = await Promise.all(readPromises);

  try {
    const res = await fetch('/api/reception', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName,
        companyName,
        phone,
        address,
        source: 'CLIENT_PORTAL',
        uploadedDocs
      })
    });
    const data = await res.json();
    if (data.success) {
      closeModal('modalClientReservation');
      loadReceptionView();
      alert(`🎉 Online Reservation Submitted Successfully!\nBooking Reference: ${data.entry.bookingRef}\nStatus: Pending Approval`);
    } else {
      alert(data.error || 'Failed to submit reservation');
    }
  } catch (err) {
    alert('Error submitting reservation: ' + err.message);
  }
}

function openNewReceptionModal() {
  const container = document.getElementById('recNewDocsContainer');
  if (container) {
    container.innerHTML = CHECKLIST_DOC_NAMES.map(doc => `
      <div class="bg-white border border-slate-200 rounded-lg p-2 flex items-center justify-between gap-2">
        <div class="truncate">
          <span class="font-bold text-slate-800 block truncate">${doc.name} ${doc.required ? '<span class="text-rose-500">*</span>' : ''}</span>
          <span class="text-[10px] text-slate-400">PDF, JPG, PNG</span>
        </div>
        <input type="file" id="newDocFile_${doc.code}" accept=".pdf,.jpg,.jpeg,.png" class="w-36 text-[10px] text-slate-500 file:mr-1 file:py-0.5 file:px-1.5 file:rounded file:border-0 file:text-[10px] file:font-bold file:bg-sky-50 file:text-sky-700">
      </div>
    `).join('');
  }
  openModal('modalNewReception');
}

async function submitNewReceptionEntry() {
  const fullName = document.getElementById('recInputFullName')?.value || '';
  const companyName = document.getElementById('recInputCompany')?.value || '';
  const phone = document.getElementById('recInputPhone')?.value || '';
  const address = document.getElementById('recInputAddress')?.value || '';
  const cargoType = document.getElementById('recInputCargoType')?.value || '';
  const declarationNo = document.getElementById('recInputRefNo')?.value || '';

  if (!fullName || !phone || !address) {
    alert('Please enter Full Name, Phone Number, and Address.');
    return;
  }

  const readPromises = [];
  CHECKLIST_DOC_NAMES.forEach(doc => {
    const fileInp = document.getElementById(`newDocFile_${doc.code}`);
    if (fileInp && fileInp.files && fileInp.files[0]) {
      const file = fileInp.files[0];
      const p = new Promise(resolve => {
        const reader = new FileReader();
        reader.onload = e => resolve({
          code: doc.code,
          fileName: file.name,
          fileUrl: e.target.result
        });
        reader.readAsDataURL(file);
      });
      readPromises.push(p);
    }
  });

  const uploadedDocs = await Promise.all(readPromises);

  try {
    const res = await fetch('/api/reception', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName,
        companyName,
        phone,
        address,
        cargoType,
        declarationNo,
        source: 'RECEPTION_DESK',
        uploadedDocs
      })
    });
    const data = await res.json();
    if (data.success) {
      closeModal('modalNewReception');
      loadReceptionView();
      alert(`Reception Entry Registered Successfully: ${data.entry.bookingRef}`);
    } else {
      alert(data.error || 'Failed to create entry');
    }
  } catch (err) {
    alert('Error creating reception entry: ' + err.message);
  }
}

function findReceptionEntry(id) {
  if (!id) return activeReceptionEntry;
  const clean = (id || '').replace(/-/g, '/').toLowerCase();
  const raw = (id || '').toLowerCase();
  return (receptionEntries || []).find(e =>
    (e.id || '').toLowerCase() === clean ||
    (e.id || '').toLowerCase() === raw ||
    (e.id || '').replace(/\//g, '-').toLowerCase() === raw ||
    (e.bookingRef || '').toLowerCase() === clean ||
    (e.bookingRef || '').toLowerCase() === raw ||
    (e.bookingRef || '').replace(/\//g, '-').toLowerCase() === raw
  ) || activeReceptionEntry;
}

function openReceptionDetails(id) {
  const entry = findReceptionEntry(id);
  if (!entry) return;
  activeReceptionEntry = entry;

  document.getElementById('recDetailRef').textContent = entry.bookingRef || entry.id;
  document.getElementById('recDetailClientHeader').textContent = `${entry.fullName} ${entry.companyName ? '• ' + entry.companyName : ''}`;

  document.getElementById('recDetailFullName').textContent = entry.fullName || '-';
  document.getElementById('recDetailCompany').textContent = entry.companyName || '— Optional —';
  document.getElementById('recDetailPhone').textContent = entry.phone || '-';
  document.getElementById('recDetailAddress').textContent = entry.address || '-';
  document.getElementById('recDetailCargo').textContent = entry.cargoType || '-';

  const statusPill = document.getElementById('recDetailStatusPill');
  if (statusPill) {
    statusPill.textContent = entry.status || 'Pending';
    if ((entry.status || '').toLowerCase() === 'approved') {
      statusPill.className = 'px-2.5 py-0.5 rounded-md font-bold text-[10px] bg-emerald-100 text-emerald-800 uppercase';
    } else if ((entry.status || '').toLowerCase() === 'rejected') {
      statusPill.className = 'px-2.5 py-0.5 rounded-md font-bold text-[10px] bg-rose-100 text-rose-800 uppercase';
    } else {
      statusPill.className = 'px-2.5 py-0.5 rounded-md font-bold text-[10px] bg-amber-100 text-amber-800 uppercase';
    }
  }

  const notesInp = document.getElementById('recDetailNotes');
  if (notesInp) notesInp.value = entry.statusNotes || '';

  renderReceptionDocsList(entry);

  openModal('modalReceptionDetails');
}

function previewImageDocByCode(entryId, docCode) {
  const entry = findReceptionEntry(entryId);
  if (!entry) return;
  const doc = (entry.documents || []).find(d => d.code === docCode || (d.code || '').toUpperCase() === (docCode || '').toUpperCase());
  if (!doc || !doc.fileUrl) {
    alert('No document file uploaded yet.');
    return;
  }

  const isPdf = (doc.fileUrl && doc.fileUrl.startsWith('data:application/pdf')) || /\.pdf$/i.test(doc.fileName || doc.fileUrl || '');

  if (isPdf) {
    const pdfWindow = window.open("");
    if (pdfWindow) {
      pdfWindow.document.write(`<iframe width='100%' height='100%' style='border:none;' src='${doc.fileUrl}'></iframe>`);
    } else {
      alert("Please allow popups to view the PDF file.");
    }
    return;
  }

  const imgEl = document.getElementById('imagePreviewImg');
  const titleEl = document.getElementById('imagePreviewTitle');
  if (imgEl) imgEl.src = doc.fileUrl;
  if (titleEl) titleEl.textContent = `${entry.bookingRef || entry.id} — ${doc.name}`;
  openModal('modalImagePreview');
}

function downloadDocByCode(entryId, docCode) {
  const entry = findReceptionEntry(entryId);
  if (!entry) return;
  const doc = (entry.documents || []).find(d => d.code === docCode || (d.code || '').toUpperCase() === (docCode || '').toUpperCase());
  if (!doc || !doc.fileUrl) return;

  const a = document.createElement('a');
  a.href = doc.fileUrl;
  a.download = doc.fileName || `${doc.name}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function renderReceptionDocsList(entry) {
  const docs = entry.documents || [];
  const uploadedCount = docs.filter(d => (d.status || '').toUpperCase() === 'UPLOADED' || (d.fileUrl && d.fileUrl.trim().length > 0) || (d.fileName && d.fileName.trim().length > 0)).length;

  const badge = document.getElementById('recDetailDocProgressBadge');
  if (badge) badge.textContent = `${uploadedCount}/10 Uploaded`;

  const container = document.getElementById('recDetailDocsList');
  if (!container) return;

  const safeId = (entry.id || '').replace(/\//g, '-');

  container.innerHTML = CHECKLIST_DOC_NAMES.map(dMeta => {
    const doc = docs.find(d => d.code === dMeta.code || (d.code || '').toUpperCase() === (dMeta.code || '').toUpperCase()) || { ...dMeta, status: 'PENDING', fileUrl: '' };
    const isUploaded = (doc.status || '').toUpperCase() === 'UPLOADED' || (doc.fileUrl && doc.fileUrl.trim().length > 0) || (doc.fileName && doc.fileName.trim().length > 0);

    const isImage = isUploaded && (
      (doc.fileUrl && doc.fileUrl.startsWith('data:image/')) ||
      /\.(jpg|jpeg|png|gif|webp|bmp)$/i.test(doc.fileName || doc.fileUrl || '')
    );

    return `
      <div class="border ${isUploaded ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200 bg-white'} rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
        <div class="flex items-start gap-2.5">
          <div class="w-8 h-8 rounded-lg ${isUploaded ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'} flex items-center justify-center font-bold flex-shrink-0 mt-0.5">
            <i data-lucide="${isUploaded ? (isImage ? 'image' : 'file-text') : 'file-text'}" class="w-4 h-4"></i>
          </div>
          <div>
            <div class="flex items-center gap-2">
              <span class="font-bold text-slate-900 text-xs">${doc.name}</span>
              ${dMeta.required ? '<span class="text-rose-500 font-bold text-[10px]">*Required</span>' : ''}
            </div>
            <div class="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
              ${isUploaded ? `
                <span class="font-semibold text-emerald-700 flex items-center gap-1">
                  <i data-lucide="paperclip" class="w-3 h-3"></i>
                  ${escapeHtml(doc.fileName || 'document.pdf')}
                </span>
                <span class="text-slate-400">• Uploaded ${doc.uploadDate || 'recently'}</span>
              ` : `
                <span class="text-amber-600 font-medium">Pending Client / Reception Upload</span>
              `}
            </div>
          </div>
        </div>

        <div class="flex items-center gap-2 self-end sm:self-center">
          ${isUploaded ? (
            isImage ? `
              <button onclick="previewImageDocByCode('${safeId}', '${doc.code}')" class="px-2.5 py-1.5 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold text-[11px] flex items-center gap-1 transition shadow-xs cursor-pointer">
                <i data-lucide="eye" class="w-3.5 h-3.5"></i>
                <span>View Image</span>
              </button>
            ` : `
              <button onclick="downloadDocByCode('${safeId}', '${doc.code}')" class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1 transition shadow-xs cursor-pointer">
                <i data-lucide="download" class="w-3.5 h-3.5"></i>
                <span>Download File</span>
              </button>
            `
          ) : ''}
          <label class="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-[11px] flex items-center gap-1 cursor-pointer transition">
            <i data-lucide="upload" class="w-3.5 h-3.5 text-slate-500"></i>
            <span>${isUploaded ? 'Replace' : 'Upload'}</span>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.gif" onchange="uploadSingleReceptionDoc('${safeId}', '${doc.code}', event)" class="hidden">
          </label>
        </div>
      </div>
    `;
  }).join('');

  refreshIcons();
}

async function updateReceptionStatus(newStatus) {
  if (!activeReceptionEntry) return;
  const notes = document.getElementById('recDetailNotes')?.value || '';
  const safeId = (activeReceptionEntry.id || '').replace(/\//g, '-');

  try {
    const res = await fetch(`/api/reception/${safeId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus, statusNotes: notes })
    });
    const data = await res.json();
    if (data.success && data.entry) {
      activeReceptionEntry = data.entry;
      const idx = (receptionEntries || []).findIndex(e => e.id === activeReceptionEntry.id);
      if (idx !== -1) receptionEntries[idx] = data.entry;

      const statusPill = document.getElementById('recDetailStatusPill');
      if (statusPill) {
        statusPill.textContent = newStatus;
        if (newStatus === 'Approved') statusPill.className = 'px-2.5 py-0.5 rounded-md font-bold text-[10px] bg-emerald-100 text-emerald-800 uppercase';
        else if (newStatus === 'Rejected') statusPill.className = 'px-2.5 py-0.5 rounded-md font-bold text-[10px] bg-rose-100 text-rose-800 uppercase';
        else statusPill.className = 'px-2.5 py-0.5 rounded-md font-bold text-[10px] bg-amber-100 text-amber-800 uppercase';
      }

      loadReceptionView();
      alert(`Status updated to ${newStatus}`);
    } else {
      alert(data.error || 'Failed to update status.');
    }
  } catch (err) {
    alert('Failed to update status: ' + err.message);
  }
}

async function saveReceptionStatusNotes() {
  if (!activeReceptionEntry) return;
  const notes = document.getElementById('recDetailNotes')?.value || '';
  const safeId = (activeReceptionEntry.id || '').replace(/\//g, '-');

  try {
    const res = await fetch(`/api/reception/${safeId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: activeReceptionEntry.status, statusNotes: notes })
    });
    const data = await res.json();
    if (data.success) {
      alert('Status notes saved successfully.');
    } else {
      alert(data.error || 'Failed to save notes.');
    }
  } catch (err) {
    alert('Failed to save notes: ' + err.message);
  }
}

async function uploadSingleReceptionDoc(entryId, docCode, event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const safeId = (entryId || '').replace(/\//g, '-');
  const reader = new FileReader();
  reader.onload = async function(e) {
    const dataUrl = e.target.result;
    try {
      const res = await fetch(`/api/reception/${safeId}/document`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          docCode,
          fileName: file.name,
          fileUrl: dataUrl,
          status: 'UPLOADED'
        })
      });
      const data = await res.json();
      if (data.success && data.entry) {
        activeReceptionEntry = data.entry;
        const idx = (receptionEntries || []).findIndex(e => e.id === activeReceptionEntry.id);
        if (idx !== -1) receptionEntries[idx] = data.entry;

        renderReceptionDocsList(data.entry);
        loadReceptionView();
        alert(`Document uploaded successfully: ${file.name}`);
      } else {
        alert(data.error || 'Failed to upload document.');
      }
    } catch (err) {
      alert('Failed to upload document: ' + err.message);
    }
  };
  reader.readAsDataURL(file);
}

async function convertReceptionToJobFile(targetId) {
  const id = targetId || (activeReceptionEntry ? activeReceptionEntry.id : null);
  if (!id) return;

  if (!confirm('Are you sure you want to convert this Reception Booking into an active Nohada Blue Job File?')) return;

  try {
    const res = await fetch(`/api/reception/${id}/convert-to-job`, {
      method: 'POST'
    });
    const data = await res.json();
    if (data.success) {
      closeModal('modalReceptionDetails');
      loadReceptionView();
      switchView('jobs');
      alert(`Success! Reception Booking converted to Job File ${data.job.fileRefNumber}`);
    } else {
      alert(data.error || 'Failed to convert');
    }
  } catch (err) {
    alert('Error converting to Job File: ' + err.message);
  }
}

function populateAssignedStaffDropdown() {
  const staffSelect = document.getElementById('njStaff');
  if (!staffSelect) return;

  const fullList = (systemUsersData && systemUsersData.length > 0) ? systemUsersData : [];

  // Filter staff members created under OPERATIONS or ADMIN roles who follow up Job Files
  const opsStaffList = fullList.filter(u => {
    const role = (u.role || '').toUpperCase();
    return role === 'OPERATIONS' || role === 'ADMIN';
  });

  const finalOpsList = opsStaffList.length > 0 ? opsStaffList : fullList;
  const currentStaffName = currentStaffUser?.displayName || currentStaffUser?.username || '';

  staffSelect.innerHTML = finalOpsList.map(u => {
    const val = u.displayName || u.username;
    const isSelected = currentStaffUser && (u.username.toLowerCase() === currentStaffUser.username.toLowerCase() || u.displayName === currentStaffName);
    return `<option value="${escapeHtml(val)}" ${isSelected ? 'selected' : ''}>${escapeHtml(val)} (${u.role || 'OPERATIONS'})</option>`;
  }).join('');
}

function resetNewJobForm() {
  const fields = [
    'njFileRef', 'njDecNumber', 'njConsignee', 'njCustomerName', 'njTin', 'njPhone', 'njAddress', 'njRep',
    'njOpeningDate', 'njBl', 'njPermitNo', 'njExporter', 'njExchangeRate',
    'njCargoDesc', 'njPkgQty', 'njGrossWeight', 'njCbm',
    'njContainer', 'njContainerOpeningNo', 'njSeal', 'njArrivalDate', 'njTillDate', 'njVessel', 'njVoyage', 'njTransportDoct', 'njDepositAmount'
  ];
  fields.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });

  const extraList = document.getElementById('njExtraContainersList');
  if (extraList) extraList.innerHTML = '';

  const otherInputs = ['njShippingLineOther', 'njDepositBankOther', 'njDjAgentOther'];
  otherInputs.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.value = '';
      el.classList.add('hidden');
    }
  });

  // Reset dropdowns to defaults
  const selects = {
    'njDivision': 'ABM',
    'njDjAgent': 'Alpha',
    'njMark': 'CY/TO CY',
    'njShippingLine': 'CMA CGM',
    'njDeliveryTerms': 'FOB',
    'njContainerType': "1*20' GP",
    'njDepositCategory': '',
    'njDepositType': 'CPO Guarantee',
    'njDepositBank': 'Bank of Abyssinia (BOA)'
  };
  Object.entries(selects).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  });

  populateAssignedStaffDropdown();

  // Reset free days
  const freeDays = document.getElementById('njFreeDays');
  if (freeDays) freeDays.value = '14';

  // Reset port radio to MOJ & clear custom Other / validation states
  const mojRadio = document.querySelector('input[name="njPort"][value="MOJ"]');
  if (mojRadio) mojRadio.checked = true;
  ['njPortOther', 'njMarkOther', 'njDeliveryTermsOther'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.value = ''; el.classList.add('hidden'); }
  });
  const suggBox = document.getElementById('njClientSuggestions');
  if (suggBox) suggBox.classList.add('hidden');
  clearAttachment('newjobDeposit');
  selectedStaffSet = new Set();
  renderSelectedStaffChips();
  const staffSearchInp = document.getElementById('njStaffSearchInput');
  if (staffSearchInp) staffSearchInp.value = '';
  clearNewJobValidation();
}

function togglePortOtherSelect(val) {
  const customInp = document.getElementById('njPortOther');
  if (customInp) {
    if (val === 'OTHER') {
      customInp.classList.remove('hidden');
      customInp.focus();
    } else {
      customInp.classList.add('hidden');
    }
  }
}

async function submitNewJobFromPage() {
  clearNewJobValidation();

  const consigneeEl = document.getElementById('njConsignee');
  const clientNameEl = document.getElementById('njClientName');
  const tinEl = document.getElementById('njTin');
  const phoneEl = document.getElementById('njPhone');
  const portOtherEl = document.getElementById('njPortOther');
  const staffTriggerEl = document.getElementById('njStaffDropdownTrigger');

  const consigneeName = (consigneeEl?.value || '').trim();
  const clientName = (clientNameEl?.value || '').trim();
  const consigneeTin = (tinEl?.value || '').trim();
  const consigneePhone = (phoneEl?.value || '').trim();

  // Selected Assigned Staff from selectedStaffSet
  const selectedStaffList = Array.from(selectedStaffSet);
  const assignedStaff = selectedStaffList.join(', ');

  let operationPort = document.getElementById('njPortSelect')?.value || 'MOJ';
  if (operationPort === 'OTHER') {
    const customPort = (portOtherEl?.value || '').trim();
    if (!customPort) {
      markFieldInvalid(portOtherEl, 'Please specify the custom Dry Port / Customs Office');
      portOtherEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      showToast('⚠️ Please specify the custom Dry Port / Customs Office name.', 'warning');
      return;
    }
    operationPort = customPort;
  }

  const initialDepositCategory = document.getElementById('njDepositCategory')?.value || '';
  const initialDepositDate = document.getElementById('njDepositDate')?.value || '';
  const initialDepositAmount = document.getElementById('njDepositAmount')?.value || '';
  const depositAmtNum = Number(initialDepositAmount || 0);
  const depositAttachmentEl = document.getElementById('newjobDepositAttachmentInput');

  let firstInvalid = null;
  const fileRefEl = document.getElementById('njFileRef');
  const fileRefNumber = (fileRefEl?.value || '').trim();

  if (!fileRefNumber) {
    markFieldInvalid(fileRefEl, 'Company File Ref No. is required *');
    firstInvalid = firstInvalid || fileRefEl;
  } else {
    const cleanRef = fileRefNumber.replace(/-/g, '/').toLowerCase();
    const isDuplicate = (currentJobs || []).some(j =>
      (j.fileRefNumber || '').replace(/-/g, '/').toLowerCase() === cleanRef ||
      (j.id || '').replace(/-/g, '/').toLowerCase() === cleanRef
    );
    if (isDuplicate) {
      markFieldInvalid(fileRefEl, `File Ref No. "${fileRefNumber}" is already registered for another client! Must be unique.`);
      firstInvalid = firstInvalid || fileRefEl;
    }
  }

  if (!consigneeName) { markFieldInvalid(consigneeEl, 'Consignee Name is required *'); firstInvalid = firstInvalid || consigneeEl; }
  if (!clientName) { markFieldInvalid(clientNameEl, 'Client Name is required *'); firstInvalid = firstInvalid || clientNameEl; }
  if (selectedStaffList.length === 0 && staffTriggerEl) {
    markFieldInvalid(staffTriggerEl, 'Please assign at least 1 staff member *');
    firstInvalid = firstInvalid || staffTriggerEl;
  }
  if (!consigneeTin) { markFieldInvalid(tinEl, 'TIN Number is required *'); firstInvalid = firstInvalid || tinEl; }
  if (!consigneePhone) { markFieldInvalid(phoneEl, 'Phone Number is required *'); firstInvalid = firstInvalid || phoneEl; }

  if (depositAmtNum > 0 && !pendingAttachments.newjobDeposit) {
    markFieldInvalid(depositAttachmentEl, 'Bank Receipt / Payment Screenshot is required when Deposit Amount > 0 *');
    firstInvalid = firstInvalid || depositAttachmentEl;
  }

  if (firstInvalid) {
    firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
    firstInvalid.focus();
    alert('⚠️ Please fill in all required fields highlighted in red (*).');
    return;
  }

  const division = document.getElementById('njDivision')?.value || 'ABM';
  const decNumber = (document.getElementById('njDecNumber')?.value || '').trim();
  const mark = (document.getElementById('njJobMark')?.value || '').trim() || 'CY/TO CY';
  const modeOfOperation = document.getElementById('njModeOperation')?.value || 'Unimodal';
  const djAgentRaw = document.getElementById('njDjAgent')?.value || 'Alpha';
  let djAgent = djAgentRaw;
  let djAgentOther = '';
  if (djAgentRaw === 'Other') {
    const djAgentOtherEl = document.getElementById('njDjAgentOther');
    djAgentOther = (djAgentOtherEl?.value || '').trim();
    if (!djAgentOther) {
      markFieldInvalid(djAgentOtherEl, 'Please specify the Djibouti Transit Agent name *');
      djAgentOtherEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      djAgentOtherEl?.focus();
      alert('⚠️ Please specify the Djibouti Transit Agent name.');
      return;
    }
  }
  const openingDate = document.getElementById('njOpeningDate')?.value || '';
  const consigneeAddress = (document.getElementById('njAddress')?.value || '').trim();
  const consigneeRep = (document.getElementById('njRep')?.value || '').trim();

  const initialDepositType = document.getElementById('njDepositType')?.value || 'Cash';
  let initialDepositBank = document.getElementById('njDepositBank')?.value || '';
  if (initialDepositBank === 'Other') {
    const customBank = (document.getElementById('njDepositBankOther')?.value || '').trim();
    initialDepositBank = customBank || 'Other Bank';
  }

  try {
    const res = await fetch('/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        division,
        fileRefNumber,
        decNumber: decNumber || undefined,
        officeCode: `DJ/${operationPort}`,
        djAgent,
        djAgentOther,
        consigneeName,
        clientName,
        customerName: clientName || consigneeRep || consigneeName,
        consigneeTin,
        consigneePhone,
        consigneeAddress,
        consigneeRep,
        mark,
        modeOfOperation,
        blNumber: 'PENDING',
        operationPort,
        assignedStaff,
        containerNumber: 'PENDING',
        containers: [],
        openingDate: openingDate || null,
        initialDepositDate: initialDepositDate || null,
        initialDepositAmount: depositAmtNum > 0 ? depositAmtNum : '',
        initialDepositBank: depositAmtNum > 0 ? (initialDepositBank || 'Bank of Abyssinia (BOA)') : '',
        initialDepositType: depositAmtNum > 0 ? initialDepositType : '',
        initialDepositCategory: depositAmtNum > 0 ? (initialDepositCategory || (initialDepositType === 'CPO Guarantee' ? 'GUARANTEE_CPO' : 'OPERATIONAL_CASH')) : '',
        initialDepositAttachment: pendingAttachments.newjobDeposit || null
      })
    });

    if (res.ok) {
      const data = await res.json();
      clearAttachment('newjobDeposit');
      resetNewJobForm();
      alert(`✅ Blue File Jacket "${data.job.fileRefNumber}" opened successfully!\n\nConsignee: ${consigneeName}\nClient: ${clientName}\nAssigned Staff: ${assignedStaff}\nMode: ${modeOfOperation}\nPort: ${operationPort}\n\nNext: Djibouti & Customs can now enter Shipment, Cargo & Container details using File Ref No. "${data.job.fileRefNumber}".`);
      await loadDashboardData();
      await loadJobCockpit(data.job.id);
    } else {
      const err = await res.json();
      alert(`Error: ${err.error || 'Failed to open job file'}`);
    }
  } catch (err) {
    console.error('Error opening new job file:', err);
    alert('Network error. Please check the server connection.');
  }
}
