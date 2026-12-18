const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 5000;
const DB_PATH = path.join(__dirname, '../data/db.json');

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// PostgreSQL Configuration
const DATABASE_URL = process.env.DATABASE_URL || "postgresql://postgres:ZBXgLFndIQXgmpJgeEMRzzHDMlhLSvoy@switchback.proxy.rlwy.net:33577/railway";
let pgPool = null;
let pgConnected = false;
let memoryCache = null;

async function initPostgres() {
  if (!DATABASE_URL) return;
  try {
    const isInternal = DATABASE_URL.includes('.railway.internal') || DATABASE_URL.includes('localhost');
    pgPool = new Pool({
      connectionString: DATABASE_URL,
      ssl: isInternal ? false : { rejectUnauthorized: false },
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000
    });

    pgPool.on('error', (err) => {
      console.error('PostgreSQL background pool error (handled):', err.message);
      pgConnected = false;
    });

    // Create state table & evolve relational schema if not exists
    await pgPool.query(`
      CREATE TABLE IF NOT EXISTS erp_state (
        id INT PRIMARY KEY DEFAULT 1,
        data JSONB NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS petty_cash (
        id VARCHAR(100) PRIMARY KEY,
        date DATE,
        entry_type VARCHAR(20) NOT NULL,
        account_source VARCHAR(100) DEFAULT 'Abmehut Telebirr',
        from_person VARCHAR(255),
        category VARCHAR(100),
        description TEXT,
        qty NUMERIC(10,2) DEFAULT 1,
        amount NUMERIC(15,2) NOT NULL,
        linked_job_ref VARCHAR(100),
        nb_note TEXT,
        attachment JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS transport_dispatches (
        id VARCHAR(100) PRIMARY KEY,
        job_id VARCHAR(100),
        file_ref VARCHAR(100),
        container_number VARCHAR(100),
        waybill_no VARCHAR(100),
        truck_plate VARCHAR(50),
        driver_name VARCHAR(255),
        driver_phone VARCHAR(50),
        route VARCHAR(100),
        dispatch_date DATE,
        delivery_date DATE,
        total_freight_etb NUMERIC(15,2) DEFAULT 0,
        advance_paid_etb NUMERIC(15,2) DEFAULT 0,
        paid_by VARCHAR(100),
        status VARCHAR(50) DEFAULT 'In Transit',
        remarks TEXT,
        attachment JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS reception (
        id VARCHAR(100) PRIMARY KEY,
        booking_ref VARCHAR(100),
        full_name VARCHAR(255) NOT NULL,
        company_name VARCHAR(255),
        phone VARCHAR(50) NOT NULL,
        address TEXT NOT NULL,
        cargo_type VARCHAR(255),
        declaration_no VARCHAR(100),
        bl_number VARCHAR(100),
        source VARCHAR(50) DEFAULT 'RECEPTION_DESK',
        status VARCHAR(50) DEFAULT 'Pending',
        status_notes TEXT,
        documents_data JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS job_containers (
        id VARCHAR(100) PRIMARY KEY,
        job_id VARCHAR(100),
        file_ref VARCHAR(100),
        container_number VARCHAR(100) NOT NULL,
        container_type VARCHAR(50),
        seal_number VARCHAR(100),
        arrival_date DATE,
        free_days INT DEFAULT 14,
        empty_returned BOOLEAN DEFAULT FALSE,
        return_date DATE,
        interchange_receipt VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS job_items (
        id VARCHAR(100) PRIMARY KEY,
        job_id VARCHAR(100),
        file_ref VARCHAR(100),
        item_no INT,
        hs_code VARCHAR(50),
        description TEXT,
        origin_country VARCHAR(50),
        qty NUMERIC(12,2),
        unit VARCHAR(30),
        net_mass_kg NUMERIC(12,2),
        gross_mass_kg NUMERIC(12,2),
        fob_usd NUMERIC(15,2),
        freight_etb NUMERIC(15,2),
        insurance_etb NUMERIC(15,2),
        other_costs_etb NUMERIC(15,2),
        dpv_etb NUMERIC(15,2),
        duty_rate NUMERIC(6,2),
        excise_rate NUMERIC(6,2),
        surtax_rate NUMERIC(6,2),
        social_rate NUMERIC(6,2),
        vat_rate NUMERIC(6,2),
        wht_rate NUMERIC(6,2),
        total_tax_etb NUMERIC(15,2),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS office_code VARCHAR(30);
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS dj_agent VARCHAR(100);
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS customer_name VARCHAR(255);
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS declarant_name VARCHAR(255);
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS exporter_name VARCHAR(255);
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS permit_no VARCHAR(100);
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS mark VARCHAR(100);
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS opening_date DATE;
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS arrival_date DATE;
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS assessment_date DATE;
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS exchange_rate NUMERIC(10,4);
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS transport_doct VARCHAR(255);
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS remarks TEXT;
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS containers_data JSONB;
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS items_data JSONB;
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS till_date DATE;
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS dj_inv_date DATE;
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS division VARCHAR(30) DEFAULT 'ABM';
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS container_opening_no VARCHAR(100);
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS finalised_year INT;
      ALTER TABLE jobs ADD COLUMN IF NOT EXISTS dj_costs JSONB;
      ALTER TABLE job_containers ADD COLUMN IF NOT EXISTS container_opening_no VARCHAR(100);
      ALTER TABLE job_containers ADD COLUMN IF NOT EXISTS till_date DATE;
      ALTER TABLE expenses ADD COLUMN IF NOT EXISTS currency VARCHAR(10) DEFAULT 'ETB';
      ALTER TABLE expenses ADD COLUMN IF NOT EXISTS original_amount NUMERIC(15,2);
      ALTER TABLE expenses ADD COLUMN IF NOT EXISTS exchange_rate NUMERIC(10,4) DEFAULT 1;
      ALTER TABLE expenses ADD COLUMN IF NOT EXISTS container_ref VARCHAR(100);
    `);

    const res = await pgPool.query('SELECT data FROM erp_state WHERE id = 1');
    if (res.rows.length === 0) {
      let initialData = { jobs: [], stats: {}, demurrageAlerts: [] };
      try {
        initialData = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
      } catch (e) {}
      await pgPool.query('INSERT INTO erp_state (id, data) VALUES (1, $1)', [JSON.stringify(initialData)]);
      memoryCache = initialData;
      console.log('✅ PostgreSQL connected & seeded with initial demo data!');
    } else {
      memoryCache = res.rows[0].data;
      console.log('✅ PostgreSQL connected! Live ERP state loaded from PostgreSQL.');
    }
    pgConnected = true;
  } catch (err) {
    console.warn('ℹ️ PostgreSQL not reachable (using local db.json fallback):', err.message);
    pgPool = null;
    pgConnected = false;
  }
}

// Helper to read database
function readDB() {
  if (memoryCache) {
    if (!memoryCache.reception) memoryCache.reception = [];
    if (!memoryCache.jobs) memoryCache.jobs = [];
    if (!memoryCache.pettyCash) memoryCache.pettyCash = [];
    if (!memoryCache.transportDispatches) memoryCache.transportDispatches = [];
    return memoryCache;
  }
  try {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH, 'utf8');
      memoryCache = JSON.parse(data);
      if (!memoryCache.reception) memoryCache.reception = [];
      if (!memoryCache.jobs) memoryCache.jobs = [];
      if (!memoryCache.pettyCash) memoryCache.pettyCash = [];
      if (!memoryCache.transportDispatches) memoryCache.transportDispatches = [];
      return memoryCache;
    }
  } catch (error) {
    console.error('Error reading db.json:', error.message);
  }
  memoryCache = { reception: [], jobs: [], pettyCash: [], transportDispatches: [], stats: {}, demurrageAlerts: [] };
  return memoryCache;
}

async function syncRelationalTables(data) {
  if (!pgPool || !pgConnected || !data) return;
  try {
    // 1. Update master state
    await pgPool.query(
      'INSERT INTO erp_state (id, data, updated_at) VALUES (1, $1, NOW()) ON CONFLICT (id) DO UPDATE SET data = $1, updated_at = NOW()',
      [JSON.stringify(data)]
    );

    const parseDate = (d) => (d && !isNaN(Date.parse(d))) ? new Date(d) : null;

    // 2. Sync Jobs & child tables
    if (Array.isArray(data.jobs)) {
      for (const j of data.jobs) {
        await pgPool.query(
          `INSERT INTO jobs (
            id, file_ref_number, office_code, dj_agent, consignee_name, customer_name,
            consignee_tin, consignee_phone, consignee_address, declarant_name, exporter_name,
            assigned_staff, status, status_step, operation_port, bl_number, permit_no, mark,
            shipping_line, vessel_name, voyage_number, origin_port, destination_port, delivery_terms,
            cargo_description, package_qty, package_type, gross_weight_kg, tare_weight_kg, cbm,
            container_number, container_type, seal_number, free_days_remaining,
            opening_date, arrival_date, assessment_date, exchange_rate, transport_doct, remarks,
            declaration_data, containers_data, items_data, raw_data
          ) VALUES (
            $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33,$34,$35,$36,$37,$38,$39,$40,$41,$42,$43,$44
          ) ON CONFLICT (id) DO UPDATE SET
            file_ref_number = EXCLUDED.file_ref_number,
            office_code = EXCLUDED.office_code,
            dj_agent = EXCLUDED.dj_agent,
            consignee_name = EXCLUDED.consignee_name,
            customer_name = EXCLUDED.customer_name,
            permit_no = EXCLUDED.permit_no,
            status = EXCLUDED.status,
            status_step = EXCLUDED.status_step,
            free_days_remaining = EXCLUDED.free_days_remaining,
            declaration_data = EXCLUDED.declaration_data,
            containers_data = EXCLUDED.containers_data,
            items_data = EXCLUDED.items_data,
            raw_data = EXCLUDED.raw_data`,
          [
            j.id, j.fileRefNumber || j.id, j.officeCode || null, j.djAgent || null,
            j.consignee ? j.consignee.name : null, j.customerName || (j.consignee ? j.consignee.customerRep : null),
            j.consignee ? j.consignee.tin : null, j.consignee ? j.consignee.phone : null, j.consignee ? j.consignee.address : null,
            j.declarantName || 'ABEMHUT TRADING PLC', j.exporterName || null,
            j.assignedStaff, j.status, j.statusStep || 1, j.operationPort, j.blNumber, j.permitNo || null, j.mark || null,
            j.shippingLine, j.vesselName, j.voyageNumber, j.originPort, j.destinationPort, j.deliveryTerms,
            j.cargoDescription, j.packageQty, j.packageType, j.grossWeightKg, j.tareWeightKg, j.cbm,
            j.containerNumber, j.containerType, j.sealNumber, j.freeDaysRemaining,
            parseDate(j.openingDate), parseDate(j.arrivalDate), parseDate(j.assessmentDate),
            j.exchangeRate || null, j.transportDoct || null, j.remarks || null,
            JSON.stringify(j.declaration || {}), JSON.stringify(j.containers || []), JSON.stringify(j.items || []), JSON.stringify(j)
          ]
        );
      }
    }

    // 3. Sync Petty Cash (Module 2)
    if (Array.isArray(data.pettyCash)) {
      for (const p of data.pettyCash) {
        await pgPool.query(
          `INSERT INTO petty_cash (id, entry_date, entry_type, account_source, from_person, category, description, qty, amount, linked_job_ref, nb_note, attachment)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
           ON CONFLICT (id) DO UPDATE SET
             entry_date = EXCLUDED.entry_date,
             entry_type = EXCLUDED.entry_type,
             account_source = EXCLUDED.account_source,
             from_person = EXCLUDED.from_person,
             category = EXCLUDED.category,
             description = EXCLUDED.description,
             qty = EXCLUDED.qty,
             amount = EXCLUDED.amount,
             linked_job_ref = EXCLUDED.linked_job_ref,
             nb_note = EXCLUDED.nb_note,
             attachment = EXCLUDED.attachment`,
          [
            p.id, parseDate(p.date), p.entryType, p.accountSource || null, p.fromPerson || null,
            p.category || null, p.description || null, Number(p.qty) || 1, Number(p.amount) || 0,
            p.linkedJobRef || null, p.nbNote || null, p.attachment ? JSON.stringify(p.attachment) : null
          ]
        );
      }
    }

    // 4. Sync Transport Dispatches (Module 3)
    if (Array.isArray(data.transportDispatches)) {
      for (const t of data.transportDispatches) {
        await pgPool.query(
          `INSERT INTO transport_dispatches (id, job_id, file_ref, container_number, waybill_no, truck_plate, driver_name, driver_phone, route, dispatch_date, delivery_date, total_freight_etb, advance_paid_etb, paid_by, status, remarks, attachment)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
           ON CONFLICT (id) DO UPDATE SET
             job_id = EXCLUDED.job_id,
             file_ref = EXCLUDED.file_ref,
             container_number = EXCLUDED.container_number,
             waybill_no = EXCLUDED.waybill_no,
             truck_plate = EXCLUDED.truck_plate,
             driver_name = EXCLUDED.driver_name,
             driver_phone = EXCLUDED.driver_phone,
             route = EXCLUDED.route,
             dispatch_date = EXCLUDED.dispatch_date,
             delivery_date = EXCLUDED.delivery_date,
             total_freight_etb = EXCLUDED.total_freight_etb,
             advance_paid_etb = EXCLUDED.advance_paid_etb,
             paid_by = EXCLUDED.paid_by,
             status = EXCLUDED.status,
             remarks = EXCLUDED.remarks,
             attachment = EXCLUDED.attachment`,
          [
            t.id, t.jobId || null, t.fileRef || null, t.containerNumber || null,
            t.waybillNo || null, t.truckPlate || null, t.driverName || null, t.driverPhone || null,
            t.route || null, parseDate(t.dispatchDate), parseDate(t.deliveryDate),
            Number(t.totalFreightEtb) || 0, Number(t.advancePaidEtb) || 0,
            t.paidBy || null, t.status || 'IN_TRANSIT', t.remarks || null,
            t.attachment ? JSON.stringify(t.attachment) : null
          ]
        );
      }
    }

    // 5. Sync Reception (Module 1)
    if (Array.isArray(data.reception)) {
      for (const r of data.reception) {
        await pgPool.query(
          `INSERT INTO reception (id, booking_ref, full_name, company_name, phone, address, cargo_type, declaration_no, bl_number, source, status, status_notes, documents_data)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
           ON CONFLICT (id) DO UPDATE SET
             booking_ref = EXCLUDED.booking_ref,
             full_name = EXCLUDED.full_name,
             company_name = EXCLUDED.company_name,
             phone = EXCLUDED.phone,
             address = EXCLUDED.address,
             cargo_type = EXCLUDED.cargo_type,
             declaration_no = EXCLUDED.declaration_no,
             bl_number = EXCLUDED.bl_number,
             source = EXCLUDED.source,
             status = EXCLUDED.status,
             status_notes = EXCLUDED.status_notes,
             documents_data = EXCLUDED.documents_data`,
          [
            r.id, r.bookingRef || r.id, r.fullName || null, r.companyName || null,
            r.phone || null, r.address || null, r.cargoType || null,
            r.declarationNo || null, r.blNumber || null, r.source || 'RECEPTION_DESK',
            r.status || 'Pending', r.statusNotes || null, JSON.stringify(r.documents || [])
          ]
        );
      }
    }
  } catch (e) {
    console.error('Relational sync error:', e.message);
  }
}

// Helper to write database
function writeDB(data) {
  memoryCache = data;
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (error) {
    console.error('Error writing db.json:', error);
  }

  // Persist asynchronously to PostgreSQL if connected
  if (pgPool && pgConnected) {
    syncRelationalTables(data).catch(err => {
      console.error('Error persisting to PostgreSQL:', err.message);
    });
  }

  return true;
}

// Helper to compute days until Till Date
function computeDaysToTillDate(tillDateStr, fallbackFreeDays) {
  if (tillDateStr) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const till = new Date(tillDateStr);
    if (!isNaN(till.getTime())) {
      till.setHours(0, 0, 0, 0);
      return Math.ceil((till.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    }
  }
  return fallbackFreeDays !== undefined && fallbackFreeDays !== null ? Number(fallbackFreeDays) : null;
}

// 1. System stats (KPIs for the 4 colored cards)
app.get('/api/stats', (req, res) => {
  const db = readDB();
  
  let totalDeposits = 0;
  let totalCpoHeld = 0;
  let totalExpenses = 0;
  let cpoHeldCount = 0;
  let cpoReturnedCount = 0;
  let activeCount = 0;
  let clearedCount = 0;
  let abmCount = 0;
  let halalCount = 0;
  let containersInTransit = 0;
  let transitMojo = 0;
  let transitNaz = 0;
  let transitKality = 0;
  let transitDjibouti = 0;
  
  db.jobs.forEach(job => {
    const div = (job.division || (job.fileRefNumber?.toUpperCase().startsWith('HALAL') ? 'HALAL' : 'ABM')).toUpperCase();
    if (div === 'HALAL') halalCount++;
    else abmCount++;

    const ctrCount = Array.isArray(job.containers) && job.containers.length > 0 ? job.containers.length : 1;

    if (job.status === 'Cleared') {
      clearedCount++;
    } else {
      activeCount++;
      containersInTransit += ctrCount;
      if (job.operationPort === 'MOJ') transitMojo += ctrCount;
      else if (job.operationPort === 'NAZ') transitNaz += ctrCount;
      else if (job.operationPort === 'KAL') transitKality += ctrCount;
      else if (job.operationPort === 'DDL') transitDjibouti += ctrCount;
    }
    
    (job.deposits || []).forEach(dep => {
      if (dep.category === 'GUARANTEE_CPO') {
        if (dep.status === 'HELD') {
          cpoHeldCount++;
          totalCpoHeld += Number(dep.amount) || 0;
        }
        if (dep.status === 'RETURNED') cpoReturnedCount++;
      }
      totalDeposits += Number(dep.amount) || 0;
    });
    
    (job.expenses || []).forEach(exp => {
      totalExpenses += Number(exp.amount) || 0;
    });
  });

  const pettyList = Array.isArray(db.pettyCash) ? db.pettyCash : [];
  let totalGebi = 0;
  let totalWochi = 0;
  pettyList.forEach(p => {
    if ((p.entryType || '').toUpperCase() === 'GEBI') totalGebi += Number(p.amount) || 0;
    else totalWochi += Number(p.amount) || 0;
  });

  const dispatches = Array.isArray(db.transportDispatches) ? db.transportDispatches : [];
  let trucksInTransit = 0;
  let transportBalanceDueEtb = 0;
  dispatches.forEach(d => {
    const st = (d.status || '').toUpperCase();
    if (st === 'IN_TRANSIT' || st === 'DISPATCHED') trucksInTransit++;
    transportBalanceDueEtb += (Number(d.totalFreightEtb || 0) - Number(d.advancePaidEtb || 0));
  });

  res.json({
    activeJobFiles: db.jobs.length,
    activeCount,
    clearedCount,
    abmCount,
    halalCount,
    totalCpoGuarantees: totalCpoHeld,
    cpoHeldCount,
    cpoReturnedCount,
    containersInTransit,
    transitMojo,
    transitNaz,
    transitKality,
    transitDjibouti,
    totalDisbursed: totalExpenses,
    pettyCashBalance: totalGebi - totalWochi,
    trucksInTransit,
    transportBalanceDueEtb
  });
});

// 2. Demurrage alerts (Dynamic Till Date + Free Days Alerts)
app.get('/api/alerts', (req, res) => {
  const db = readDB();
  const dynamicAlerts = [];

  (db.jobs || []).forEach(job => {
    if (job.status === 'Cleared') return;
    const daysLeft = computeDaysToTillDate(job.tillDate, job.freeDaysRemaining);
    if (daysLeft !== null && daysLeft <= 5) {
      const isCritical = daysLeft <= 2;
      dynamicAlerts.push({
        id: `alert-${job.id}`,
        jobId: job.id,
        fileRef: job.fileRefNumber,
        container: job.containerNumber,
        consignee: job.consignee?.name || job.customerName || 'N/A',
        port: job.operationPort || 'MOJ',
        tillDate: job.tillDate || null,
        freeDaysRemaining: daysLeft,
        status: isCritical ? 'CRITICAL' : 'WARNING',
        message: daysLeft < 0
          ? `OVERDUE by ${Math.abs(daysLeft)} day(s) — Demurrage accruing!`
          : daysLeft === 0
            ? `Expires TODAY — Immediate release or extension required!`
            : `${daysLeft} day(s) left before Till Date (${job.tillDate || 'demurrage'})`
      });
    }
  });

  res.json(dynamicAlerts);
});

// 3. Get all jobs (with search & filter)
app.get('/api/jobs', (req, res) => {
  const db = readDB();
  const { search, port, status, djAgent, division, finalisedYear } = req.query;
  
  let jobs = db.jobs.map(job => {
    // calculate ledger totals
    const totalDeposits = (job.deposits || []).reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
    const operatingCash = totalDeposits;
    const totalExpenses = (job.expenses || []).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const netBalance = operatingCash - totalExpenses;
    
    const heldCpo = (job.deposits || []).find(d => d.category === 'GUARANTEE_CPO' && d.status === 'HELD');
    const containersCount = Array.isArray(job.containers) && job.containers.length > 0
      ? job.containers.length
      : (job.containerNumber && job.containerNumber !== 'PENDING' ? 1 : 0);

    const resolvedDivision = job.division || (job.fileRefNumber?.toUpperCase().startsWith('HALAL') ? 'HALAL' : 'ABM');
    const daysToTillDate = computeDaysToTillDate(job.tillDate, job.freeDaysRemaining);
    const djCostTotalUsd = Number(job.djCosts?.totalUsd || 0);
    const djCostTotalEtb = Number(job.djCosts?.totalEtb || 0);

    return {
      ...job,
      division: resolvedDivision,
      daysToTillDate,
      djCostTotalUsd,
      djCostTotalEtb,
      totalDeposits,
      operatingCash,
      totalExpenses,
      netBalance,
      containersCount,
      cpoStatus: heldCpo ? 'HELD' : 'RETURNED'
    };
  });

  if (search) {
    const q = search.toLowerCase();
    jobs = jobs.filter(j => 
      j.fileRefNumber.toLowerCase().includes(q) ||
      (j.consignee?.name || '').toLowerCase().includes(q) ||
      (j.customerName || '').toLowerCase().includes(q) ||
      (j.consignee?.tin || '').toLowerCase().includes(q) ||
      (j.blNumber || '').toLowerCase().includes(q) ||
      (j.permitNo || '').toLowerCase().includes(q) ||
      (j.containerOpeningNo || '').toLowerCase().includes(q) ||
      (j.declaration?.decNumber || '').toLowerCase().includes(q) ||
      (j.declaration?.regNumber || '').toLowerCase().includes(q) ||
      (j.declaration?.assessmentNo || '').toLowerCase().includes(q) ||
      (j.containerNumber || '').toLowerCase().includes(q) ||
      (j.containers || []).some(c => (c.containerNumber || '').toLowerCase().includes(q))
    );
  }

  if (port && port !== 'ALL') {
    jobs = jobs.filter(j => j.operationPort === port);
  }

  if (status && status !== 'ALL') {
    jobs = jobs.filter(j => j.status.toLowerCase() === status.toLowerCase());
  }

  if (djAgent && djAgent !== 'ALL') {
    jobs = jobs.filter(j => (j.djAgent || '').toLowerCase() === djAgent.toLowerCase());
  }

  if (division && division !== 'ALL') {
    jobs = jobs.filter(j => (j.division || 'ABM').toUpperCase() === division.toUpperCase());
  }

  if (finalisedYear && finalisedYear !== 'ALL') {
    jobs = jobs.filter(j => {
      const yr = j.finalisedYear || (j.declaration?.decDate ? new Date(j.declaration.decDate).getFullYear() : (j.openingDate ? new Date(j.openingDate).getFullYear() : 2026));
      return String(yr) === String(finalisedYear);
    });
  }

  res.json(jobs);
});

// 4. Get single job detail (The Master Cockpit)
app.get('/api/jobs/:id', (req, res) => {
  const db = readDB();
  const idOrRef = req.params.id;
  const job = db.jobs.find(j => j.id === idOrRef || j.fileRefNumber.replace('/', '-') === idOrRef || j.fileRefNumber === idOrRef);
  
  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  const guaranteeCpos = (job.deposits || []).filter(d => d.category === 'GUARANTEE_CPO');
  const operatingCash = (job.deposits || [])
    .filter(d => d.category === 'OPERATIONAL_CASH')
    .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
  const totalExpenses = (job.expenses || []).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const serviceChargeEtb = Number(job.billing?.serviceChargeEtb || 0);
  const officeChargeEtb = Number(job.billing?.officeChargeEtb || 0);
  const totalBilled = totalExpenses + serviceChargeEtb + officeChargeEtb;
  const netBalance = operatingCash - totalBilled;

  const jobRefNorm = (job.fileRefNumber || '').trim().toLowerCase();
  const linkedPettyCash = (db.pettyCash || []).filter(p =>
    p.linkedJobRef && p.linkedJobRef.trim().toLowerCase() === jobRefNorm
  );
  const linkedTransport = (db.transportDispatches || []).filter(t =>
    (t.jobId && t.jobId === job.id) ||
    (t.fileRef && t.fileRef.trim().toLowerCase() === jobRefNorm)
  );

  res.json({
    ...job,
    linkedPettyCash,
    linkedTransport,
    financialSummary: {
      totalGuaranteeCpo: guaranteeCpos.reduce((sum, d) => sum + (Number(d.amount) || 0), 0),
      totalOperatingCash: operatingCash,
      totalExpenses,
      serviceChargeEtb,
      officeChargeEtb,
      totalBilled,
      netBalance,
      balanceStatus: netBalance < 0 ? 'CLIENT_OWES_NOHADA' : netBalance > 0 ? 'REFUND_DUE' : 'SETTLED'
    }
  });
});

// 4b. Create New Job File (Digital Blue File Jacket - Full Master Registry Support)
app.post('/api/jobs', (req, res) => {
  const db = readDB();
  const {
    fileRefNumber,
    officeCode,
    djAgent,
    consigneeName,
    customerName,
    consigneeTin,
    consigneePhone,
    consigneeAddress,
    consigneeRep,
    declarantName,
    exporterName,
    blNumber,
    permitNo,
    containerOpeningNo,
    decNumber,
    mark,
    containerNumber,
    containerType,
    containers,
    items,
    operationPort,
    assignedStaff,
    shippingLine,
    deliveryTerms,
    cargoDescription,
    packageQty,
    grossWeightKg,
    cbm,
    sealNumber,
    freeDaysRemaining,
    openingDate,
    arrivalDate,
    tillDate,
    assessmentDate,
    djInvDate,
    division,
    finalisedYear,
    djCosts,
    exchangeRate,
    transportDoct,
    remarks,
    vesselName,
    voyageNumber,
    initialDepositAmount,
    initialDepositBank,
    initialDepositType,
    initialDepositCategory
  } = req.body;

  if (!consigneeName) {
    return res.status(400).json({ error: 'Consignee Name is required.' });
  }
  if (!fileRefNumber || !String(fileRefNumber).trim()) {
    return res.status(400).json({ error: 'Company File Ref No. is required.' });
  }

  const cleanFileRef = String(fileRefNumber).trim();

  // Enforce STRICT UNIQUENESS across all Job Files
  const existingJob = (db.jobs || []).find(j =>
    (j.fileRefNumber || '').toLowerCase() === cleanFileRef.toLowerCase() ||
    (j.fileRefNumber || '').replace(/\//g, '-').toLowerCase() === cleanFileRef.replace(/\//g, '-').toLowerCase()
  );

  if (existingJob) {
    return res.status(400).json({
      error: `Company File Ref No. "${cleanFileRef}" is already registered for client "${existingJob.consignee?.name || 'another client'}". File Ref No. must be unique.`
    });
  }

  const safeBlNumber = (blNumber && String(blNumber).trim()) ? String(blNumber).trim() : 'PENDING';

  const generatedRef = cleanFileRef;
  const jobId = generatedRef.replace(/\//g, '-');

  const initialDeposits = [];
  if (initialDepositAmount && Number(initialDepositAmount) > 0) {
    const cat = initialDepositCategory || (initialDepositType === 'CPO Guarantee' ? 'GUARANTEE_CPO' : 'OPERATIONAL_CASH');
    initialDeposits.push({
      id: `dep-${Date.now()}`,
      date: openingDate || new Date().toISOString().split('T')[0],
      amount: Number(initialDepositAmount),
      type: initialDepositType || 'Bank Deposit',
      bank: initialDepositBank || 'Bank of Abyssinia (BOA)',
      category: cat,
      purpose: cat === 'GUARANTEE_CPO' ? 'Container Empty Return Guarantee' : 'Initial Operational Deposit',
      status: cat === 'GUARANTEE_CPO' ? 'HELD' : 'ACTIVE',
      returnedTo: null,
      returnDate: null,
      remarks: 'Registered upon file opening',
      attachment: req.body.initialDepositAttachment || null
    });
  }

  const portNames = {
    'MOJ': 'Mojo Dry Port',
    'NAZ': 'Adama / Nazreth Dry Port (NAZ00)',
    'KAL': 'Kality Dry Port',
    'DDL': 'Dewele / Djibouti'
  };

  // Normalize multi-container array (supports both containers[] array and legacy single container fields)
  const normalizedContainers = Array.isArray(containers) && containers.length > 0
    ? containers.map((c, idx) => ({
        id: c.id || `ctr-${Date.now()}-${idx + 1}`,
        containerNumber: c.containerNumber || 'PENDING',
        containerType: c.containerType || containerType || "1*20' GP",
        sealNumber: c.sealNumber || sealNumber || '',
        arrivalDate: c.arrivalDate || arrivalDate || null,
        freeDays: Number(c.freeDays || freeDaysRemaining) || 14,
        emptyReturned: !!c.emptyReturned,
        returnDate: c.returnDate || null,
        interchangeReceipt: c.interchangeReceipt || null
      }))
    : [{
        id: `ctr-${Date.now()}-1`,
        containerNumber: containerNumber || 'PENDING',
        containerType: containerType || "1*20' GP",
        sealNumber: sealNumber || 'SEAL-' + Math.floor(1000000 + Math.random() * 9000000),
        arrivalDate: arrivalDate || null,
        freeDays: Number(freeDaysRemaining) || 14,
        emptyReturned: false,
        returnDate: null,
        interchangeReceipt: null
      }];

  const primaryContainer = normalizedContainers[0];
  const resolvedPort = operationPort || (officeCode && officeCode.includes('NAZ') ? 'NAZ' : officeCode && officeCode.includes('KAL') ? 'KAL' : officeCode && officeCode.includes('DDL') ? 'DDL' : 'MOJ');

  // Compute Till Date if arrivalDate provided and tillDate omitted
  let resolvedTillDate = tillDate || null;
  if (!resolvedTillDate && arrivalDate) {
    const arr = new Date(arrivalDate);
    if (!isNaN(arr.getTime())) {
      arr.setDate(arr.getDate() + (Number(freeDaysRemaining) || 14));
      resolvedTillDate = arr.toISOString().split('T')[0];
    }
  }
  const resolvedDivision = division || (generatedRef.toUpperCase().startsWith('HALAL') ? 'HALAL' : 'ABM');

  const newJob = {
    id: jobId,
    fileRefNumber: generatedRef,
    division: resolvedDivision,
    officeCode: officeCode || `DJ/${resolvedPort}`,
    djAgent: djAgent || 'DJIBODDA TRANSIT',
    customerName: customerName || consigneeRep || consigneeName,
    consignee: {
      name: consigneeName,
      tin: consigneeTin || 'Pending TIN',
      phone: consigneePhone || '',
      address: consigneeAddress || 'Addis Ababa',
      customerRep: customerName || consigneeRep || consigneeName
    },
    declarantName: declarantName || 'ABEMHUT TRADING PLC',
    exporterName: exporterName || '',
    assignedStaff: assignedStaff || 'Imran (0911525317)',
    status: 'In Transit',
    statusStep: 2,
    operationPort: resolvedPort,
    blNumber: safeBlNumber,
    permitNo: permitNo || '',
    containerOpeningNo: containerOpeningNo || '',
    mark: mark || 'CY/TO CY',
    shippingLine: shippingLine || 'CMA CGM',
    vesselName: vesselName || '',
    voyageNumber: voyageNumber || '',
    originPort: 'Nansha Pt (China)',
    destinationPort: portNames[resolvedPort] || 'Mojo Dry Port',
    deliveryTerms: deliveryTerms || 'FOB',
    cargoDescription: cargoDescription || 'General Commercial Cargo',
    packageQty: Number(packageQty) || 100,
    packageType: 'Packages (PK)',
    grossWeightKg: Number(grossWeightKg) || 0,
    tareWeightKg: 2180,
    cbm: Number(cbm) || 0,
    containerNumber: primaryContainer.containerNumber,
    containerType: primaryContainer.containerType,
    sealNumber: primaryContainer.sealNumber,
    freeDaysRemaining: primaryContainer.freeDays,
    containers: normalizedContainers,
    items: Array.isArray(items) ? items : [],
    djCosts: djCosts || null,
    openingDate: openingDate || new Date().toISOString().split('T')[0],
    arrivalDate: arrivalDate || null,
    tillDate: resolvedTillDate,
    assessmentDate: assessmentDate || null,
    djInvDate: djInvDate || null,
    finalisedYear: finalisedYear ? Number(finalisedYear) : null,
    exchangeRate: exchangeRate ? Number(exchangeRate) : null,
    transportDoct: transportDoct || '',
    remarks: remarks || '',
    declaration: {
      decRequestDate: openingDate || new Date().toISOString().split('T')[0],
      decNumber: decNumber || 'Pending Dec',
      decDate: null,
      regNumber: null,
      regDate: null,
      assessmentNo: null,
      assessmentDate: assessmentDate || null,
      receiptNo: null,
      receiptDate: null,
      customsTaxTotal: 0,
      transitPermitted: true,
      emptyGuaranteeApproved: false
    },
    deposits: initialDeposits,
    expenses: [],
    documents: [
      { code: '001', name: 'Import Licence', ref: 'Verified in eCMS', date: new Date().toISOString().split('T')[0], status: 'verified' },
      { code: '004', name: 'Commercial Invoice', ref: 'INV-' + blNumber, date: new Date().toISOString().split('T')[0], status: 'verified' },
      { code: '005', name: 'Packing List', ref: 'PL-' + blNumber, date: new Date().toISOString().split('T')[0], status: 'verified' },
      { code: '006', name: 'Bill of Lading', ref: blNumber, date: new Date().toISOString().split('T')[0], status: 'verified' },
      { code: '007', name: 'Certificate of Origin', ref: 'CO-CN', date: new Date().toISOString().split('T')[0], status: 'verified' },
      { code: '008', name: 'Bank Permit / Debit Advice', ref: permitNo || 'BP-PENDING', date: permitNo ? new Date().toISOString().split('T')[0] : null, status: permitNo ? 'verified' : 'missing' },
      { code: '034', name: 'Insurance Cost Voucher', ref: 'INS-PENDING', date: null, status: 'missing' },
      { code: 'DEC', name: 'Customs Assessment Notice', ref: 'Assessment Pending', date: null, status: 'missing' },
      { code: 'GRN', name: 'Guarantee Letter for Empty Return', ref: 'Pending Approval', date: null, status: 'missing' },
      { code: 'INT', name: 'Empty Container Interchange Receipt', ref: 'Pending Return', date: null, status: 'missing' }
    ]
  };

  db.jobs.unshift(newJob);
  writeDB(db);

  res.status(201).json({ success: true, job: newJob });
});

// 4b-2. Update Job Master Fields / Containers / Items
app.put('/api/jobs/:id', (req, res) => {
  const db = readDB();
  const idOrRef = req.params.id;
  const job = db.jobs.find(j => j.id === idOrRef || j.fileRefNumber.replace('/', '-') === idOrRef || j.fileRefNumber === idOrRef);
  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  const updatable = [
    'division', 'officeCode', 'djAgent', 'customerName', 'declarantName', 'exporterName',
    'permitNo', 'containerOpeningNo', 'mark', 'openingDate', 'arrivalDate', 'tillDate',
    'assessmentDate', 'djInvDate', 'finalisedYear', 'exchangeRate', 'transportDoct',
    'remarks', 'operationPort', 'assignedStaff', 'blNumber', 'shippingLine',
    'vesselName', 'voyageNumber', 'originPort', 'packageQty', 'grossWeightKg', 'cbm',
    'freeDaysRemaining', 'containerNumber', 'containerType', 'sealNumber',
    'cargoDescription', 'deliveryTerms', 'containers', 'items', 'djCosts'
  ];

  updatable.forEach(field => {
    if (req.body[field] !== undefined) {
      job[field] = req.body[field];
    }
  });

  if (Array.isArray(job.containers) && job.containers.length > 0) {
    job.containerNumber = job.containers[0].containerNumber;
    job.containerType = job.containers[0].containerType;
    job.sealNumber = job.containers[0].sealNumber;
  }

  writeDB(db);
  res.json({ success: true, job });
});

// 4b-2b. Save Djibouti Cost Matrix (ONLY DJ / HALAL PAYMENT)
app.put('/api/jobs/:id/dj-costs', (req, res) => {
  const db = readDB();
  const idOrRef = req.params.id;
  const job = db.jobs.find(j => j.id === idOrRef || j.fileRefNumber.replace('/', '-') === idOrRef || j.fileRefNumber === idOrRef);
  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  const c = req.body || {};
  const usdFields = [
    'declaration', 'demurrage', 'service', 'portCharges', 'agentFee',
    'correction', 'capitainerie', 'seal', 'custom', 'ectn',
    'offloading', 'labour', 'transferCharge', 'officeCharge', 'doct'
  ];
  let totalUsd = 0;
  const cleaned = {};
  usdFields.forEach(f => {
    const val = Number(c[f]) || 0;
    cleaned[f] = val;
    totalUsd += val;
  });

  const rate = Number(c.exchangeRate) || Number(job.exchangeRate) || 161.8102;
  const transportEtb = Number(c.transportEtb) || 0;
  const totalEtb = Number(((totalUsd * rate) + transportEtb).toFixed(2));

  job.djCosts = {
    ...cleaned,
    exchangeRate: rate,
    transportEtb,
    totalUsd: Number(totalUsd.toFixed(2)),
    totalEtb,
    updatedAt: new Date().toISOString().split('T')[0]
  };
  if (c.tillDate !== undefined) job.tillDate = c.tillDate;
  if (c.djInvDate !== undefined) job.djInvDate = c.djInvDate;

  // Auto-sync Djibouti Costs to Itemized Disbursed Job Expenses
  if (!job.expenses) job.expenses = [];
  const existingDjExpIdx = job.expenses.findIndex(e => (e.category || '').includes('Djibouti Port') || (e.description || '').includes('ONLY DJ'));
  const djExpenseItem = {
    id: existingDjExpIdx !== -1 ? job.expenses[existingDjExpIdx].id : `exp-dj-${Date.now()}`,
    date: job.djCosts.updatedAt || new Date().toISOString().split('T')[0],
    category: 'Djibouti Port & Loading',
    description: `[ONLY DJ Sheet] Djibouti Port, Demurrage & Transit Costs ($${totalUsd.toFixed(2)} USD @ ${rate.toFixed(2)})`,
    currency: 'ETB',
    originalAmount: totalUsd,
    exchangeRate: rate,
    amount: totalEtb,
    paidTo: job.djAgent || 'DJIBODDA TRANSIT',
    receiptNo: `DJ-${job.fileRefNumber.slice(-4)}`
  };

  if (existingDjExpIdx !== -1) {
    job.expenses[existingDjExpIdx] = djExpenseItem;
  } else {
    job.expenses.push(djExpenseItem);
  }

  writeDB(db);
  res.json({ success: true, djCosts: job.djCosts, tillDate: job.tillDate });
});

// 4b-3. Add Container to an Existing Job
app.post('/api/jobs/:id/containers', (req, res) => {
  const db = readDB();
  const idOrRef = req.params.id;
  const job = db.jobs.find(j => j.id === idOrRef || j.fileRefNumber.replace('/', '-') === idOrRef || j.fileRefNumber === idOrRef);
  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  const { containerNumber, containerType, sealNumber, arrivalDate, freeDays } = req.body;
  if (!containerNumber) {
    return res.status(400).json({ error: 'Container Number is required.' });
  }

  if (!Array.isArray(job.containers)) {
    job.containers = job.containerNumber && job.containerNumber !== 'PENDING'
      ? [{
          id: `ctr-${job.id}-1`,
          containerNumber: job.containerNumber,
          containerType: job.containerType || "1*20' GP",
          sealNumber: job.sealNumber || '',
          arrivalDate: job.arrivalDate || null,
          freeDays: job.freeDaysRemaining || 14,
          emptyReturned: false
        }]
      : [];
  }

  const newCtr = {
    id: `ctr-${Date.now()}`,
    containerNumber,
    containerType: containerType || "1*20' GP",
    sealNumber: sealNumber || '',
    arrivalDate: arrivalDate || job.arrivalDate || null,
    freeDays: Number(freeDays) || 14,
    emptyReturned: false,
    returnDate: null,
    interchangeReceipt: null
  };

  job.containers.push(newCtr);
  if (!job.containerNumber || job.containerNumber === 'PENDING') {
    job.containerNumber = newCtr.containerNumber;
    job.containerType = newCtr.containerType;
  }

  writeDB(db);
  res.status(201).json({ success: true, container: newCtr, containers: job.containers });
});

// 4b-4. Mark Container Empty Returned / Update Container
app.put('/api/jobs/:id/containers/:containerId', (req, res) => {
  const db = readDB();
  const idOrRef = req.params.id;
  const job = db.jobs.find(j => j.id === idOrRef || j.fileRefNumber.replace('/', '-') === idOrRef || j.fileRefNumber === idOrRef);
  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  const ctr = (job.containers || []).find(c => c.id === req.params.containerId || c.containerNumber === req.params.containerId);
  if (!ctr) {
    return res.status(404).json({ error: 'Container not found' });
  }

  Object.assign(ctr, req.body);
  writeDB(db);
  res.json({ success: true, container: ctr });
});

// 4c. Toggle Document Verified Status & Upload Attachment
app.put('/api/jobs/:id/document', (req, res) => {
  const db = readDB();
  const idOrRef = req.params.id;
  const { docCode, status, attachment, ref } = req.body;

  const job = db.jobs.find(j => j.id === idOrRef || j.fileRefNumber === idOrRef);
  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  const doc = (job.documents || []).find(d => d.code === docCode);
  if (!doc) {
    return res.status(404).json({ error: 'Document code not found' });
  }

  doc.status = status || (doc.status === 'verified' ? 'missing' : 'verified');
  doc.date = new Date().toISOString().split('T')[0];
  if (attachment !== undefined) doc.attachment = attachment;
  if (ref !== undefined) doc.ref = ref;
  writeDB(db);

  res.json({ success: true, document: doc });
});

// 4d. Delete Job File
app.delete('/api/jobs/:id', (req, res) => {
  const db = readDB();
  const idOrRef = req.params.id;

  const initialCount = db.jobs.length;
  db.jobs = db.jobs.filter(j => j.id !== idOrRef && j.fileRefNumber !== idOrRef);

  if (db.jobs.length === initialCount) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  writeDB(db);
  res.json({ success: true, message: 'Job deleted successfully' });
});

// 4e. Update Job Progress Stage (1 to 7)
app.put('/api/jobs/:id/stage', (req, res) => {
  const db = readDB();
  const idOrRef = req.params.id;
  const { stage } = req.body;
  const stageNum = Math.max(1, Math.min(7, Number(stage) || 1));

  const job = db.jobs.find(j => j.id === idOrRef || j.fileRefNumber === idOrRef);
  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  job.statusStep = stageNum;

  // Sync human-readable status
  const stageNames = {
    1: 'Doc Received',
    2: 'At Djibouti',
    3: 'In Transit',
    4: 'Customs Check',
    5: 'Tax Paid',
    6: 'Cleared',
    7: 'Cleared'
  };
  job.status = stageNames[stageNum] || job.status;

  writeDB(db);
  res.json({ success: true, job });
});

// 4f. Update Job Customs Tax Assessment Notice (from eCMS or Tax Estimator)
app.put('/api/jobs/:id/tax-assessment', (req, res) => {
  const db = readDB();
  const idOrRef = req.params.id;
  const {
    decNumber, decDate, regNumber, regDate, assessmentNo, assessmentDate,
    receiptNo, receiptDate, mode, exchangeRate, bankPermitNo, items,
    duty, excise, surtax, socialWelfare, vat, withholding, totalTaxPaid
  } = req.body;

  const job = db.jobs.find(j => j.id === idOrRef || j.fileRefNumber === idOrRef);
  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  if (!job.declaration) job.declaration = {};
  if (decNumber !== undefined) job.declaration.decNumber = decNumber;
  if (decDate !== undefined) job.declaration.decDate = decDate;
  if (regNumber !== undefined) job.declaration.regNumber = regNumber;
  if (regDate !== undefined) job.declaration.regDate = regDate;
  if (assessmentNo !== undefined) job.declaration.assessmentNo = assessmentNo;
  if (assessmentDate !== undefined) {
    job.declaration.assessmentDate = assessmentDate;
    job.assessmentDate = assessmentDate;
  }
  if (receiptDate !== undefined) job.declaration.receiptDate = receiptDate;
  if (exchangeRate !== undefined) job.exchangeRate = Number(exchangeRate) || job.exchangeRate;
  if (bankPermitNo !== undefined) job.permitNo = bankPermitNo;
  if (Array.isArray(items)) job.items = items;

  if (!job.declaration.taxBreakdown) job.declaration.taxBreakdown = {};

  const tax = job.declaration.taxBreakdown;
  if (receiptNo !== undefined) {
    tax.receiptNo = receiptNo;
    job.declaration.receiptNo = receiptNo;
  }
  if (mode !== undefined) tax.mode = mode;
  if (duty !== undefined) tax.importDuty = Number(duty) || 0;
  if (excise !== undefined) tax.exciseTax = Number(excise) || 0;
  if (surtax !== undefined) tax.surtax = Number(surtax) || 0;
  if (socialWelfare !== undefined) tax.socialWelfareTax = Number(socialWelfare) || 0;
  if (vat !== undefined) tax.vat = Number(vat) || 0;
  if (withholding !== undefined) tax.withholdingTax = Number(withholding) || 0;

  const calculatedTotal = (tax.importDuty || 0) + (tax.exciseTax || 0) + (tax.surtax || 0) + (tax.socialWelfareTax || 0) + (tax.vat || 0) + (tax.withholdingTax || 0);
  tax.totalTaxPaid = Number(totalTaxPaid) || calculatedTotal;
  job.declaration.customsTaxTotal = tax.totalTaxPaid;

  writeDB(db);
  res.json({ success: true, declaration: job.declaration });
});

// 5. Add Deposit / CPO
app.post('/api/cpo/deposit', (req, res) => {
  const db = readDB();
  const { jobId, amount, type, bank, category, purpose, remarks, attachment } = req.body;

  const job = db.jobs.find(j => j.id === jobId || j.fileRefNumber === jobId);
  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  const newDeposit = {
    id: `dep-${Date.now()}`,
    date: new Date().toISOString().split('T')[0],
    amount: Number(amount),
    type: type || 'CPO Guarantee',
    bank: bank || 'Bank of Abyssinia (BOA)',
    category: category || 'GUARANTEE_CPO',
    purpose: purpose || 'Container Guarantee',
    status: category === 'GUARANTEE_CPO' ? 'HELD' : 'ACTIVE',
    returnedTo: null,
    returnDate: null,
    remarks: remarks || '',
    attachment: attachment || null
  };

  if (!job.deposits) job.deposits = [];
  job.deposits.push(newDeposit);
  writeDB(db);

  res.status(201).json({ success: true, deposit: newDeposit });
});

// 6. Return CPO Guarantee to Client
app.put('/api/cpo/return/:depositId', (req, res) => {
  const db = readDB();
  const { depositId } = req.params;
  const { returnedTo, returnDate, remarks } = req.body;

  let found = false;
  let updatedDeposit = null;

  db.jobs.forEach(job => {
    (job.deposits || []).forEach(dep => {
      if (dep.id === depositId) {
        dep.status = 'RETURNED';
        dep.returnedTo = returnedTo || 'Customer Agent';
        dep.returnDate = returnDate || new Date().toISOString().split('T')[0];
        if (remarks) dep.remarks = remarks;
        found = true;
        updatedDeposit = dep;
      }
    });
  });

  if (!found) {
    return res.status(404).json({ error: 'Deposit record not found' });
  }

  writeDB(db);
  res.json({ success: true, deposit: updatedDeposit });
});

// 6b. Get all CPOs and Deposits across all jobs (Master CPO Registry)
app.get('/api/cpo', (req, res) => {
  const db = readDB();
  const { bank, status } = req.query;

  let allDeposits = [];
  db.jobs.forEach(job => {
    const depositsList = job.deposits || [];
    const expensesList = job.expenses || [];
    const opCash = depositsList.reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const expSum = expensesList.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const svc = Number(job.billing?.serviceChargeEtb || 0) + Number(job.billing?.officeChargeEtb || 0);
    const netBalance = opCash - (expSum + svc);

    depositsList.forEach(dep => {
      let resolvedStatus = dep.status;
      if (netBalance < 0 && dep.status !== 'RETURNED') {
        resolvedStatus = 'UNPAID';
      }

      allDeposits.push({
        ...dep,
        status: resolvedStatus,
        netBalance,
        jobId: job.id,
        fileRefNumber: job.fileRefNumber,
        consigneeName: job.consignee?.name || 'N/A',
        consigneeTin: job.consignee?.tin || '',
        blNumber: job.blNumber,
        containerNumber: job.containerNumber,
        operationPort: job.operationPort
      });
    });
  });

  if (bank && bank !== 'ALL') {
    allDeposits = allDeposits.filter(d => d.bank.toLowerCase().includes(bank.toLowerCase()));
  }

  if (status && status !== 'ALL') {
    allDeposits = allDeposits.filter(d => d.status.toLowerCase() === status.toLowerCase());
  }

  // Sort: HELD first, then by date desc
  allDeposits.sort((a, b) => {
    if (a.status === 'HELD' && b.status !== 'HELD') return -1;
    if (a.status !== 'HELD' && b.status === 'HELD') return 1;
    return new Date(b.date) - new Date(a.date);
  });

  res.json(allDeposits);
});

// 7. Add Disbursed Expense (Supports ETB, USD, DJF with Exchange Rate & Payment Screenshot Attachment)
app.post('/api/expenses', (req, res) => {
  const db = readDB();
  const { jobId, category, description, amount, currency, originalAmount, exchangeRate, paidTo, receiptNo, containerRef, date, attachment } = req.body;

  const job = db.jobs.find(j => j.id === jobId || j.fileRefNumber === jobId);
  if (!job) {
    return res.status(404).json({ error: 'Job file not found' });
  }

  const resolvedCurrency = currency || 'ETB';
  const resolvedRate = Number(exchangeRate) || 1;
  const resolvedOriginal = originalAmount !== undefined ? Number(originalAmount) : Number(amount);
  const computedEtbAmount = amount !== undefined && amount !== ''
    ? Number(amount)
    : Number((resolvedOriginal * resolvedRate).toFixed(2));

  const newExpense = {
    id: `exp-${Date.now()}`,
    date: date || new Date().toISOString().split('T')[0],
    category: category || 'Transport',
    description: description || 'Port clearance expense',
    currency: resolvedCurrency,
    originalAmount: resolvedOriginal,
    exchangeRate: resolvedRate,
    amount: computedEtbAmount,
    paidTo: paidTo || 'Driver/Vendor',
    receiptNo: receiptNo || `RCP-${Math.floor(1000 + Math.random() * 9000)}`,
    containerRef: containerRef || null,
    attachment: attachment || null
  };

  if (!job.expenses) job.expenses = [];
  job.expenses.push(newExpense);
  writeDB(db);

  res.status(201).json({ success: true, expense: newExpense });
});

// 7b. Client Running Balance Summary (Previous Outstanding + Current Sum across Jobs)
app.get('/api/clients/summary', (req, res) => {
  const db = readDB();
  const clientMap = {};

  (db.jobs || []).forEach(job => {
    const clientName = (job.consignee?.name || job.customerName || 'Unknown Client').trim();
    const key = clientName.toUpperCase();

    if (!clientMap[key]) {
      clientMap[key] = {
        clientName,
        tin: job.consignee?.tin || '',
        phone: job.consignee?.phone || '',
        jobCount: 0,
        activeJobs: 0,
        clearedJobs: 0,
        totalOperatingCash: 0,
        totalGuaranteeCpo: 0,
        totalExpenses: 0,
        netBalance: 0,
        jobs: []
      };
    }

    const c = clientMap[key];
    c.jobCount += 1;
    if (job.status === 'Cleared') c.clearedJobs += 1;
    else c.activeJobs += 1;

    const opCash = (job.deposits || []).filter(d => d.category === 'OPERATIONAL_CASH').reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const cpoHeld = (job.deposits || []).filter(d => d.category === 'GUARANTEE_CPO' && d.status === 'HELD').reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const expTotal = (job.expenses || []).reduce((s, e) => s + (Number(e.amount) || 0), 0)
      + Number(job.billing?.serviceChargeEtb || 0)
      + Number(job.billing?.officeChargeEtb || 0);

    c.totalOperatingCash += opCash;
    c.totalGuaranteeCpo += cpoHeld;
    c.totalExpenses += expTotal;
    c.netBalance = c.totalOperatingCash - c.totalExpenses;
    c.jobs.push({
      id: job.id,
      fileRefNumber: job.fileRefNumber,
      status: job.status,
      operatingCash: opCash,
      expenses: expTotal,
      netBalance: opCash - expTotal
    });
  });

  res.json(Object.values(clientMap));
});

// 8. Tax Calculation Engine (Direct formula from TAX.xlsx & eCMS Declaration)
app.post('/api/tax/estimate', (req, res) => {
  const { exchangeRate = 125.50, items = [] } = req.body;

  let grandTotalFobUsd = 0;
  let grandTotalFreightEtb = 0;
  let grandTotalInsuranceEtb = 0;
  let grandTotalOtherEtb = 0;
  let grandTotalDpvEtb = 0;
  let grandTotalDutyEtb = 0;
  let grandTotalExciseEtb = 0;
  let grandTotalSurtaxEtb = 0;
  let grandTotalSocialEtb = 0;
  let grandTotalVatEtb = 0;
  let grandTotalWhtEtb = 0;
  let grandTotalTaxEtb = 0;

  const calculatedItems = items.map((item, index) => {
    const qty = Number(item.qty) || 1;
    const unitPriceUsd = Number(item.unitPriceUsd) || 0;
    const fobUsd = qty * unitPriceUsd;
    
    const freightEtb = Number(item.freightEtb) || 0;
    const insuranceEtb = Number(item.insuranceEtb) || 0;
    const otherEtb = Number(item.otherEtb) || 0;

    // DPV Formula
    const dpvEtb = (fobUsd * exchangeRate) + freightEtb + insuranceEtb + otherEtb;
    
    // Per-item Ethiopian Tariff Rates (defaults match standard garments, overridable per HS code)
    const dutyRate = item.dutyRate !== undefined ? Number(item.dutyRate) : 0.35;
    const exciseRate = item.exciseRate !== undefined ? Number(item.exciseRate) : 0.057;
    const surtaxRate = item.surtaxRate !== undefined ? Number(item.surtaxRate) : 0.10;
    const socialRate = item.socialRate !== undefined ? Number(item.socialRate) : 0.03;
    const vatRate = item.vatRate !== undefined ? Number(item.vatRate) : 0.15;
    const whtRate = item.whtRate !== undefined ? Number(item.whtRate) : 0.03;
    
    const dutyEtb = dpvEtb * dutyRate;
    const exciseEtb = (dpvEtb + dutyEtb) * exciseRate;
    const surtaxEtb = (dpvEtb + dutyEtb + exciseEtb) * surtaxRate;
    const socialEtb = dpvEtb * socialRate;
    const vatEtb = (dpvEtb + dutyEtb + exciseEtb + surtaxEtb + socialEtb) * vatRate;
    const whtEtb = dpvEtb * whtRate;
    const totalTaxEtb = dutyEtb + exciseEtb + surtaxEtb + socialEtb + vatEtb + whtEtb;

    grandTotalFobUsd += fobUsd;
    grandTotalFreightEtb += freightEtb;
    grandTotalInsuranceEtb += insuranceEtb;
    grandTotalOtherEtb += otherEtb;
    grandTotalDpvEtb += dpvEtb;
    grandTotalDutyEtb += dutyEtb;
    grandTotalExciseEtb += exciseEtb;
    grandTotalSurtaxEtb += surtaxEtb;
    grandTotalSocialEtb += socialEtb;
    grandTotalVatEtb += vatEtb;
    grandTotalWhtEtb += whtEtb;
    grandTotalTaxEtb += totalTaxEtb;

    return {
      id: item.id || index + 1,
      hsCode: item.hsCode || '',
      description: item.description,
      qty,
      unitPriceUsd,
      fobUsd: Number(fobUsd.toFixed(2)),
      freightEtb: Number(freightEtb.toFixed(2)),
      insuranceEtb: Number(insuranceEtb.toFixed(2)),
      otherEtb: Number(otherEtb.toFixed(2)),
      dpvEtb: Number(dpvEtb.toFixed(2)),
      dutyRate,
      exciseRate,
      surtaxRate,
      socialRate,
      dutyEtb: Number(dutyEtb.toFixed(2)),
      exciseEtb: Number(exciseEtb.toFixed(2)),
      surtaxEtb: Number(surtaxEtb.toFixed(2)),
      socialEtb: Number(socialEtb.toFixed(2)),
      vatEtb: Number(vatEtb.toFixed(2)),
      whtEtb: Number(whtEtb.toFixed(2)),
      totalTaxEtb: Number(totalTaxEtb.toFixed(2))
    };
  });

  res.json({
    exchangeRate,
    items: calculatedItems,
    totals: {
      totalFobUsd: Number(grandTotalFobUsd.toFixed(2)),
      totalFreightEtb: Number(grandTotalFreightEtb.toFixed(2)),
      totalInsuranceEtb: Number(grandTotalInsuranceEtb.toFixed(2)),
      totalOtherEtb: Number(grandTotalOtherEtb.toFixed(2)),
      totalDpvEtb: Number(grandTotalDpvEtb.toFixed(2)),
      totalDutyEtb: Number(grandTotalDutyEtb.toFixed(2)),
      totalExciseEtb: Number(grandTotalExciseEtb.toFixed(2)),
      totalSurtaxEtb: Number(grandTotalSurtaxEtb.toFixed(2)),
      totalSocialEtb: Number(grandTotalSocialEtb.toFixed(2)),
      totalVatEtb: Number(grandTotalVatEtb.toFixed(2)),
      totalWhtEtb: Number(grandTotalWhtEtb.toFixed(2)),
      grandTotalTaxEtb: Number(grandTotalTaxEtb.toFixed(2))
    }
  });
});

// =============================================================================
// MODULE 2: FINANCE, OFFICE PETTY CASH (GEBI / WOCHI) & TREASURY APIs
// =============================================================================

// 9. Finance Overview KPIs
app.get('/api/finance/overview', async (req, res) => {
  const db = readDB();
  const pettyList = Array.isArray(db.pettyCash) ? db.pettyCash : [];

  let totalGebi = 0;
  let totalWochi = 0;
  pettyList.forEach(p => {
    const amt = Number(p.amount) || 0;
    if (p.entryType === 'GEBI') totalGebi += amt;
    else totalWochi += amt;
  });

  let totalOperatingCash = 0;
  let totalJobExpenses = 0;
  let totalCpoHeld = 0;
  let cpoHeldCount = 0;
  let totalClientReceivables = 0;
  let totalClientPayables = 0;

  (db.jobs || []).forEach(job => {
    const opCash = (job.deposits || []).filter(d => d.category === 'OPERATIONAL_CASH').reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const expSum = (job.expenses || []).reduce((s, e) => s + (Number(e.amount) || 0), 0);
    (job.deposits || []).forEach(d => {
      if (d.category === 'GUARANTEE_CPO' && d.status === 'HELD') {
        totalCpoHeld += Number(d.amount) || 0;
        cpoHeldCount++;
      }
    });
    totalOperatingCash += opCash;
    totalJobExpenses += expSum;
    const net = opCash - expSum;
    if (net < 0) totalClientReceivables += Math.abs(net);
    else if (net > 0) totalClientPayables += net;
  });

  let totalServiceRevenue = 0;
  (db.invoices || []).forEach(inv => {
    totalServiceRevenue += Number(inv.totalEtb || inv.total || 0);
  });

  let freightBalanceDue = 0;
  (db.transports || []).forEach(t => {
    const agreed = Number(t.agreedFreightEtb || t.agreedRate || 0);
    const paid = Number(t.advancePaidEtb || t.advancePaid || 0) + Number(t.finalPaidEtb || 0);
    if (agreed > paid) freightBalanceDue += (agreed - paid);
  });

  const monthFilter = req.query.month ? String(req.query.month) : new Date().toISOString().slice(0, 7);
  const categoryMap = {};
  (db.jobs || []).forEach(job => {
    (job.expenses || []).forEach(e => {
      if (!monthFilter || String(e.date || '').startsWith(monthFilter)) {
        const cat = e.category || 'General Job Expense';
        categoryMap[cat] = (categoryMap[cat] || 0) + (Number(e.amount) || 0);
      }
    });
  });
  pettyList.forEach(p => {
    if (p.entryType !== 'GEBI' && (!monthFilter || String(p.date || '').startsWith(monthFilter))) {
      const cat = p.category || 'Petty Cash WOCHI';
      categoryMap[cat] = (categoryMap[cat] || 0) + (Number(p.amount) || 0);
    }
  });
  const expenseByCategory = Object.entries(categoryMap)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  const hrBatchPaid = (db.hr?.payrollRuns || []).reduce((s, r) => s + (Number(r.totalNetPay) || 0), 0);
  const hrBatchGross = (db.hr?.payrollRuns || []).reduce((s, r) => s + (Number(r.totalGross || r.totalBasic || 0)), 0);
  const payrollEmployerPension = (db.hr?.payrollRuns || []).reduce((s, r) => s + (Number(r.totalEmployerPension) || 0), 0);
  const hrIndPaid = (db.hr?.individualPayouts || []).reduce((s, p) => s + (Number(p.amountEtb ?? p.totalPay) || 0), 0);
  const totalHrPayrollPaid = hrBatchPaid + hrIndPaid;
  const payrollGrossCost = hrBatchGross + payrollEmployerPension + hrIndPaid;
  const activeAdvancesBalance = (db.hr?.advances || []).filter(a => a.status === 'ACTIVE').reduce((s, a) => s + (Number(a.remainingBalanceEtb) || 0), 0);
  const netProfit = totalServiceRevenue - totalWochi - payrollEmployerPension;

  let fxRates = null;
  try {
    fxRates = await getDailyFxRates(false);
  } catch (e) {
    fxRates = { base: 'ETB', rates: { ETB: 1, USD: 126.5, DJF: 0.71, CNY: 17.4 }, source: 'fallback' };
  }

  res.json({
    month: monthFilter,
    totalGebi,
    totalWochi,
    pettyCashBalance: totalGebi - totalWochi,
    pettyEntriesCount: pettyList.length,
    totalOperatingCash,
    totalClientDeposits: totalOperatingCash,
    totalJobExpenses,
    totalServiceRevenue,
    totalCpoHeld,
    cpoHeldCount,
    totalClientReceivables,
    totalClientOutstanding: totalClientReceivables,
    totalClientPayables,
    freightBalanceDue,
    totalHrPayrollPaid,
    hrBatchPaid,
    hrIndPaid,
    payrollGrossCost,
    payrollEmployerPension,
    activeAdvancesBalance,
    netProfit,
    expenseByCategory,
    fxRates
  });
});

// 10. Get Office Petty Cash Entries (GEBI / WOCHI)
app.get('/api/finance/petty-cash', (req, res) => {
  const db = readDB();
  const { account, type, search } = req.query;
  let entries = Array.isArray(db.pettyCash) ? [...db.pettyCash] : [];

  let totalGebi = 0;
  let totalWochi = 0;
  entries.forEach(p => {
    const amt = Number(p.amount) || 0;
    if (p.entryType === 'GEBI') totalGebi += amt;
    else totalWochi += amt;
  });

  if (account && account !== 'ALL') {
    entries = entries.filter(e => (e.accountSource || '').toLowerCase() === account.toLowerCase());
  }
  if (type && type !== 'ALL') {
    entries = entries.filter(e => (e.entryType || '').toUpperCase() === type.toUpperCase());
  }
  if (search) {
    const q = search.toLowerCase();
    entries = entries.filter(e =>
      (e.description || '').toLowerCase().includes(q) ||
      (e.fromPerson || '').toLowerCase().includes(q) ||
      (e.linkedJobRef || '').toLowerCase().includes(q) ||
      (e.nbNote || '').toLowerCase().includes(q) ||
      (e.category || '').toLowerCase().includes(q)
    );
  }

  entries.sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0));

  res.json({
    summary: {
      totalGebi,
      totalWochi,
      balance: totalGebi - totalWochi
    },
    entries
  });
});

// 11. Add Petty Cash Entry (GEBI or WOCHI)
app.post('/api/finance/petty-cash', (req, res) => {
  const db = readDB();
  if (!Array.isArray(db.pettyCash)) db.pettyCash = [];

  const {
    date, entryType, accountSource, fromPerson, category,
    description, qty, amount, linkedJobRef, nbNote, attachment
  } = req.body;

  if (!amount || Number(amount) <= 0) {
    return res.status(400).json({ error: 'Valid amount is required.' });
  }
  const typeNormalized = (entryType || 'WOCHI').toUpperCase() === 'GEBI' ? 'GEBI' : 'WOCHI';

  const newEntry = {
    id: `pc-${Date.now()}`,
    date: date || new Date().toISOString().split('T')[0],
    entryType: typeNormalized,
    accountSource: accountSource || 'Abmehut Telebirr',
    fromPerson: fromPerson || '',
    category: category || (typeNormalized === 'GEBI' ? 'Cash In (GEBI)' : 'Office Expense'),
    description: description || (typeNormalized === 'GEBI' ? `Cash received from ${fromPerson || 'Office'}` : 'Petty cash expense'),
    qty: Number(qty) || 1,
    amount: Number(amount),
    linkedJobRef: linkedJobRef || '',
    nbNote: nbNote || '',
    attachment: attachment || null,
    createdAt: new Date().toISOString()
  };

  // Sync to Job File Expenses or Deposits if linkedJobRef is provided
  if (linkedJobRef && String(linkedJobRef).trim().length > 0) {
    const cleanRef = String(linkedJobRef).trim().toLowerCase().replace(/-/g, '/');
    const matchedJob = (db.jobs || []).find(j =>
      (j.fileRefNumber || '').toLowerCase().replace(/-/g, '/') === cleanRef ||
      (j.id || '').toLowerCase().replace(/-/g, '/') === cleanRef
    );

    if (matchedJob) {
      if (typeNormalized === 'WOCHI') {
        if (!matchedJob.expenses) matchedJob.expenses = [];
        matchedJob.expenses.push({
          id: `exp-pc-${Date.now()}`,
          date: newEntry.date,
          category: newEntry.category || 'Petty Cash Disbursed',
          description: `[Petty Cash WOCHI] ${newEntry.description}`,
          currency: 'ETB',
          originalAmount: newEntry.amount,
          exchangeRate: 1,
          amount: newEntry.amount,
          paidTo: newEntry.fromPerson || 'Office Cashier',
          receiptNo: `PC-${newEntry.id.slice(-4)}`
        });
      } else {
        if (!matchedJob.deposits) matchedJob.deposits = [];
        matchedJob.deposits.push({
          id: `dep-pc-${Date.now()}`,
          date: newEntry.date,
          amount: newEntry.amount,
          type: 'Bank Transfer / Telebirr',
          bank: newEntry.accountSource || 'Abmehut Telebirr',
          category: 'OPERATIONAL_CASH',
          purpose: `[Petty Cash GEBI] ${newEntry.description}`,
          status: 'ACTIVE'
        });
      }
    }
  }

  db.pettyCash.unshift(newEntry);
  writeDB(db);

  res.status(201).json({ success: true, entry: newEntry });
});

// 11b. Update Petty Cash Entry
app.put('/api/finance/petty-cash/:id', (req, res) => {
  const db = readDB();
  if (!Array.isArray(db.pettyCash)) db.pettyCash = [];
  const idx = db.pettyCash.findIndex(e => e.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Petty cash entry not found' });
  }
  const existing = db.pettyCash[idx];
  const { date, entryType, accountSource, fromPerson, category, description, qty, amount, linkedJobRef, nbNote, attachment } = req.body;
  const typeNormalized = entryType ? (entryType.toUpperCase() === 'GEBI' ? 'GEBI' : 'WOCHI') : existing.entryType;

  db.pettyCash[idx] = {
    ...existing,
    date: date !== undefined ? date : existing.date,
    entryType: typeNormalized,
    accountSource: accountSource !== undefined ? accountSource : existing.accountSource,
    fromPerson: fromPerson !== undefined ? fromPerson : existing.fromPerson,
    category: category !== undefined ? category : existing.category,
    description: description !== undefined ? description : existing.description,
    qty: qty !== undefined ? (Number(qty) || 1) : existing.qty,
    amount: amount !== undefined ? Number(amount) : existing.amount,
    linkedJobRef: linkedJobRef !== undefined ? linkedJobRef : existing.linkedJobRef,
    nbNote: nbNote !== undefined ? nbNote : existing.nbNote,
    attachment: attachment !== undefined ? attachment : existing.attachment
  };

  writeDB(db);
  res.json({ success: true, entry: db.pettyCash[idx] });
});

// 12. Delete Petty Cash Entry
app.delete('/api/finance/petty-cash/:id', (req, res) => {
  const db = readDB();
  if (!Array.isArray(db.pettyCash)) db.pettyCash = [];
  const before = db.pettyCash.length;
  db.pettyCash = db.pettyCash.filter(e => e.id !== req.params.id);
  if (db.pettyCash.length === before) {
    return res.status(404).json({ error: 'Petty cash entry not found' });
  }
  writeDB(db);
  res.json({ success: true });
});

// =========================================================================
// MODULE 3: INLAND TRANSPORT, FLEET & WAYBILL DISPATCH ROUTES
// =========================================================================

app.get('/api/transport', (req, res) => {
  const { status, search } = req.query;
  const db = readDB();
  let dispatches = db.transportDispatches || [];

  if (status && status !== 'ALL') {
    dispatches = dispatches.filter(d => (d.status || '').toUpperCase() === status.toUpperCase());
  }
  if (search) {
    const q = search.toLowerCase();
    dispatches = dispatches.filter(d =>
      (d.fileRef && d.fileRef.toLowerCase().includes(q)) ||
      (d.containerNumber && d.containerNumber.toLowerCase().includes(q)) ||
      (d.waybillNo && d.waybillNo.toLowerCase().includes(q)) ||
      (d.truckPlate && d.truckPlate.toLowerCase().includes(q)) ||
      (d.driverName && d.driverName.toLowerCase().includes(q)) ||
      (d.route && d.route.toLowerCase().includes(q)) ||
      (d.paidBy && d.paidBy.toLowerCase().includes(q))
    );
  }

  const allDispatches = db.transportDispatches || [];
  let totalFreightEtb = 0;
  let totalAdvanceEtb = 0;
  let inTransitCount = 0;
  let deliveredCount = 0;

  allDispatches.forEach(d => {
    totalFreightEtb += Number(d.totalFreightEtb || 0);
    totalAdvanceEtb += Number(d.advancePaidEtb || 0);
    const st = (d.status || '').toUpperCase();
    if (st === 'IN_TRANSIT' || st === 'DISPATCHED') inTransitCount++;
    else if (st === 'DELIVERED') deliveredCount++;
  });

  dispatches = [...dispatches].sort((a, b) => new Date(b.dispatchDate || b.createdAt || 0) - new Date(a.dispatchDate || a.createdAt || 0));

  res.json({
    summary: {
      totalDispatches: allDispatches.length,
      inTransitCount,
      deliveredCount,
      totalFreightEtb,
      totalAdvanceEtb,
      balanceDueEtb: totalFreightEtb - totalAdvanceEtb
    },
    dispatches
  });
});

app.post('/api/transport', (req, res) => {
  const {
    jobId,
    fileRef,
    containerNumber,
    waybillNo,
    truckPlate,
    driverName,
    driverPhone,
    route,
    dispatchDate,
    deliveryDate,
    totalFreightEtb,
    advancePaidEtb,
    paidBy,
    status,
    remarks,
    attachment,
    syncToJobExpenses
  } = req.body;

  if (!truckPlate && !waybillNo) {
    return res.status(400).json({ error: 'Truck Plate or Waybill / Transport Doct # is required' });
  }

  const db = readDB();
  if (!db.transportDispatches) db.transportDispatches = [];

  const cleanRef = (fileRef || '').trim().toLowerCase();
  const matchedJob = (db.jobs || []).find(j =>
    (jobId && j.id === jobId) ||
    (cleanRef && j.fileRefNumber && (
      j.fileRefNumber.toLowerCase() === cleanRef ||
      j.fileRefNumber.replace('/', '-').toLowerCase() === cleanRef
    ))
  );

  const freight = Number(totalFreightEtb || 0);
  const advance = Number(advancePaidEtb || 0);
  const cleanDispatchDate = dispatchDate || new Date().toISOString().split('T')[0];

  const newDispatch = {
    id: `tr-${Date.now()}`,
    jobId: matchedJob ? matchedJob.id : (jobId || ''),
    fileRef: matchedJob ? matchedJob.fileRefNumber : (fileRef || ''),
    containerNumber: (containerNumber || '').trim(),
    waybillNo: (waybillNo || '').trim(),
    truckPlate: (truckPlate || '').trim(),
    driverName: (driverName || '').trim(),
    driverPhone: (driverPhone || '').trim(),
    route: (route || 'Djibouti -> Mojo').trim(),
    dispatchDate: cleanDispatchDate,
    deliveryDate: deliveryDate || '',
    totalFreightEtb: freight,
    advancePaidEtb: advance,
    paidBy: (paidBy || '').trim(),
    status: (status || 'IN_TRANSIT').toUpperCase(),
    remarks: (remarks || '').trim(),
    attachment: attachment || null,
    createdAt: new Date().toISOString()
  };

  db.transportDispatches.push(newDispatch);

  let syncedExpense = null;
  if (syncToJobExpenses && matchedJob && (advance > 0 || freight > 0)) {
    if (!matchedJob.expenses) matchedJob.expenses = [];
    const syncAmount = advance > 0 ? advance : freight;
    syncedExpense = {
      id: `exp-tr-${newDispatch.id}`,
      date: cleanDispatchDate,
      category: 'Transport',
      description: `Inland Freight (${newDispatch.waybillNo || 'No WB'} / ${newDispatch.truckPlate || 'No Plate'}) - ${newDispatch.route}`,
      currency: 'ETB',
      originalAmount: syncAmount,
      exchangeRate: 1,
      amount: syncAmount,
      paidTo: newDispatch.paidBy || newDispatch.driverName || 'Transport Driver',
      receiptNo: newDispatch.waybillNo || '',
      containerRef: newDispatch.containerNumber || '',
      attachment: attachment || null
    };
    matchedJob.expenses.push(syncedExpense);
  }

  writeDB(db);
  res.status(201).json({ dispatch: newDispatch, syncedExpense });
});

app.put('/api/transport/:id', (req, res) => {
  const { id } = req.params;
  const db = readDB();
  const idx = (db.transportDispatches || []).findIndex(d => d.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Dispatch record not found' });

  const existing = db.transportDispatches[idx];
  const updated = {
    ...existing,
    ...req.body,
    id: existing.id,
    totalFreightEtb: req.body.totalFreightEtb !== undefined ? Number(req.body.totalFreightEtb) : existing.totalFreightEtb,
    advancePaidEtb: req.body.advancePaidEtb !== undefined ? Number(req.body.advancePaidEtb) : existing.advancePaidEtb,
    status: req.body.status ? req.body.status.toUpperCase() : existing.status
  };

  db.transportDispatches[idx] = updated;

  // Auto-update synced Transport expense on linked Job if it exists
  const cleanRef = (updated.fileRef || '').trim().toLowerCase();
  const matchedJob = (db.jobs || []).find(j =>
    (updated.jobId && j.id === updated.jobId) ||
    (cleanRef && j.fileRefNumber && (
      j.fileRefNumber.toLowerCase() === cleanRef ||
      j.fileRefNumber.replace('/', '-').toLowerCase() === cleanRef
    ))
  );
  if (matchedJob && Array.isArray(matchedJob.expenses)) {
    const syncExp = matchedJob.expenses.find(e =>
      e.id === `exp-tr-${updated.id}` ||
      (e.category === 'Transport' && updated.waybillNo && e.receiptNo === updated.waybillNo)
    );
    const paidAmt = Number(updated.advancePaidEtb || 0) > 0 ? Number(updated.advancePaidEtb) : Number(updated.totalFreightEtb || 0);
    if (syncExp && paidAmt > 0) {
      syncExp.amount = paidAmt;
      syncExp.originalAmount = paidAmt;
      syncExp.paidTo = updated.paidBy || updated.driverName || syncExp.paidTo;
      syncExp.description = `Inland Freight (${updated.waybillNo || 'No WB'} / ${updated.truckPlate || 'No Plate'}) - ${updated.route}`;
      if (updated.attachment) syncExp.attachment = updated.attachment;
    }
  }

  writeDB(db);
  res.json(updated);
});

app.delete('/api/transport/:id', (req, res) => {
  const { id } = req.params;
  const db = readDB();
  const beforeLen = (db.transportDispatches || []).length;
  db.transportDispatches = (db.transportDispatches || []).filter(d => d.id !== id);
  if (db.transportDispatches.length === beforeLen) {
    return res.status(404).json({ error: 'Dispatch record not found' });
  }
  writeDB(db);
  res.json({ success: true });
});

// =========================================================================
// MODULE 4: CLIENT INVOICING, SERVICE CHARGE (S. CHARGE) & SETTLEMENT
// =========================================================================

app.get('/api/finance/invoices', (req, res) => {
  const { status, search } = req.query;
  const db = readDB();

  let invoices = (db.jobs || []).map(job => {
    const operatingCash = (job.deposits || [])
      .filter(d => d.category === 'OPERATIONAL_CASH')
      .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
    const totalExpenses = (job.expenses || []).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const b = job.billing || {};
    const serviceChargeEtb = Number(b.serviceChargeEtb || 0);
    const officeChargeEtb = Number(b.officeChargeEtb || 0);
    const totalBilled = totalExpenses + serviceChargeEtb + officeChargeEtb;
    const netBalance = operatingCash - totalBilled;

    let paymentStatus = (b.paymentStatus || '').toUpperCase();
    if (!paymentStatus) {
      paymentStatus = netBalance >= 0 ? 'PAID' : operatingCash > 0 ? 'PARTIAL' : 'UNPAID';
    }

    return {
      jobId: job.id,
      fileRefNumber: job.fileRefNumber,
      consigneeName: job.consignee?.name || job.customerName || 'Unknown Client',
      consigneeTin: job.consignee?.tin || '',
      blNumber: job.blNumber || '',
      operationPort: job.operationPort || 'MOJ',
      jobStatus: job.status || '',
      invoiceNo: b.invoiceNo || `INV-${(job.fileRefNumber || job.id).replace('/', '-')}`,
      invoiceDate: b.invoiceDate || job.openingDate || '',
      serviceChargeEtb,
      officeChargeEtb,
      totalExpenses,
      totalBilled,
      totalOperatingCash: operatingCash,
      netBalance,
      paymentStatus,
      notes: b.notes || ''
    };
  });

  const summary = {
    totalServiceRevenue: invoices.reduce((s, x) => s + x.serviceChargeEtb + x.officeChargeEtb, 0),
    totalBilledEtb: invoices.reduce((s, x) => s + x.totalBilled, 0),
    totalCollectedEtb: invoices.reduce((s, x) => s + x.totalOperatingCash, 0),
    totalOutstandingEtb: invoices.reduce((s, x) => s + (x.netBalance < 0 ? Math.abs(x.netBalance) : 0), 0)
  };

  if (status && status !== 'ALL') {
    invoices = invoices.filter(x => x.paymentStatus === status.toUpperCase());
  }
  if (search) {
    const q = search.toLowerCase();
    invoices = invoices.filter(x =>
      (x.fileRefNumber && x.fileRefNumber.toLowerCase().includes(q)) ||
      (x.consigneeName && x.consigneeName.toLowerCase().includes(q)) ||
      (x.invoiceNo && x.invoiceNo.toLowerCase().includes(q))
    );
  }

  res.json({ summary, invoices });
});

app.put('/api/jobs/:id/billing', (req, res) => {
  const db = readDB();
  const idOrRef = req.params.id;
  const job = (db.jobs || []).find(j => j.id === idOrRef || j.fileRefNumber.replace('/', '-') === idOrRef || j.fileRefNumber === idOrRef);
  if (!job) return res.status(404).json({ error: 'Job file not found' });

  const { invoiceNo, invoiceDate, serviceChargeEtb, officeChargeEtb, paymentStatus, notes } = req.body;
  const existing = job.billing || {};

  job.billing = {
    invoiceNo: invoiceNo !== undefined ? String(invoiceNo).trim() : (existing.invoiceNo || `INV-${job.fileRefNumber.replace('/', '-')}`),
    invoiceDate: invoiceDate !== undefined ? invoiceDate : (existing.invoiceDate || new Date().toISOString().split('T')[0]),
    serviceChargeEtb: serviceChargeEtb !== undefined ? Number(serviceChargeEtb || 0) : Number(existing.serviceChargeEtb || 0),
    officeChargeEtb: officeChargeEtb !== undefined ? Number(officeChargeEtb || 0) : Number(existing.officeChargeEtb || 0),
    paymentStatus: paymentStatus ? String(paymentStatus).toUpperCase() : (existing.paymentStatus || 'UNPAID'),
    notes: notes !== undefined ? String(notes).trim() : (existing.notes || '')
  };

  // Auto-sync Service Charge & Office Fees into Itemized Disbursed Job Expenses
  if (!job.expenses) job.expenses = [];
  const totalSvcFee = job.billing.serviceChargeEtb + job.billing.officeChargeEtb;
  if (totalSvcFee > 0) {
    const existingSvcExpIdx = job.expenses.findIndex(e => (e.category || '').includes('Agency Service Fee') || (e.description || '').includes('S. Charge'));
    const svcExpenseItem = {
      id: existingSvcExpIdx !== -1 ? job.expenses[existingSvcExpIdx].id : `exp-svc-${Date.now()}`,
      date: job.billing.invoiceDate || new Date().toISOString().split('T')[0],
      category: 'Nohada Agency Service Fee',
      description: `[S. Charge & Billing] Agency Service Charge (${job.billing.serviceChargeEtb.toLocaleString()} ETB) + Office Fee (${job.billing.officeChargeEtb.toLocaleString()} ETB)`,
      currency: 'ETB',
      originalAmount: totalSvcFee,
      exchangeRate: 1,
      amount: totalSvcFee,
      paidTo: 'Nohada Trading PLC',
      receiptNo: job.billing.invoiceNo
    };

    if (existingSvcExpIdx !== -1) {
      job.expenses[existingSvcExpIdx] = svcExpenseItem;
    } else {
      job.expenses.push(svcExpenseItem);
    }
  }

  writeDB(db);
  res.json({ success: true, billing: job.billing });
});

// =============================================================================
// RECEPTION & 10-POINT DOCUMENT CHECKLIST ENDPOINTS
// =============================================================================

function defaultChecklistDocuments() {
  return [
    { code: "DOC_INV", name: "1. Commercial Invoice", required: true, status: "PENDING", fileUrl: "", fileName: "", uploadDate: null },
    { code: "DOC_PKG", name: "2. Packing List", required: true, status: "PENDING", fileUrl: "", fileName: "", uploadDate: null },
    { code: "DOC_BOL", name: "3. Bill of Lading (BL / AWB)", required: true, status: "PENDING", fileUrl: "", fileName: "", uploadDate: null },
    { code: "DOC_BANK", name: "4. Bank Import Permit & FX Approval", required: true, status: "PENDING", fileUrl: "", fileName: "", uploadDate: null },
    { code: "DOC_COO", name: "5. Certificate of Origin (COO)", required: true, status: "PENDING", fileUrl: "", fileName: "", uploadDate: null },
    { code: "DOC_DEC", name: "6. Customs Duty & Tax Declaration", required: true, status: "PENDING", fileUrl: "", fileName: "", uploadDate: null },
    { code: "DOC_TIN", name: "7. TIN & Business License Copy", required: true, status: "PENDING", fileUrl: "", fileName: "", uploadDate: null },
    { code: "DOC_INS", name: "8. Insurance Certificate", required: true, status: "PENDING", fileUrl: "", fileName: "", uploadDate: null },
    { code: "DOC_QUAL", name: "9. Quality / Inspection Cert (ECA/SONCAP)", required: false, status: "PENDING", fileUrl: "", fileName: "", uploadDate: null },
    { code: "DOC_AUTH", name: "10. Authorization & Support Letter", required: true, status: "PENDING", fileUrl: "", fileName: "", uploadDate: null }
  ];
}

function initReceptionData(db) {
  if (!db.reception || !Array.isArray(db.reception) || db.reception.length === 0) {
    db.reception = [
      {
        id: "ABM00246/26",
        bookingRef: "ABM00246/26",
        fullName: "Abebe Bikila",
        companyName: "Ethiopian Coffee Export PLC",
        phone: "0911223344",
        address: "Addis Ababa / Kirkos / Woreda 03",
        cargoType: "Import Customs Clearing (40ft HQ Container)",
        declarationNo: "DEC-884920",
        blNumber: "MSK-9948271",
        source: "CLIENT_PORTAL",
        status: "Pending",
        statusNotes: "Documents uploaded, awaiting Bank Permit confirmation.",
        createdAt: "2026-03-30T10:15:00Z",
        updatedAt: "2026-03-30T10:15:00Z",
        documents: [
          { code: "DOC_INV", name: "1. Commercial Invoice", required: true, status: "UPLOADED", fileUrl: "/uploads/invoice_001.pdf", fileName: "Commercial_Invoice_Abebe.pdf", uploadDate: "2026-03-30" },
          { code: "DOC_PKG", name: "2. Packing List", required: true, status: "UPLOADED", fileUrl: "/uploads/packing_001.pdf", fileName: "Packing_List_Abebe.pdf", uploadDate: "2026-03-30" },
          { code: "DOC_BOL", name: "3. Bill of Lading (BL / AWB)", required: true, status: "UPLOADED", fileUrl: "/uploads/bl_001.pdf", fileName: "Bill_of_Lading_MSK.pdf", uploadDate: "2026-03-30" },
          { code: "DOC_BANK", name: "4. Bank Import Permit & FX Approval", required: true, status: "PENDING", fileUrl: "", fileName: "", uploadDate: null },
          { code: "DOC_COO", name: "5. Certificate of Origin (COO)", required: true, status: "UPLOADED", fileUrl: "/uploads/coo_001.pdf", fileName: "Origin_Certificate.pdf", uploadDate: "2026-03-30" },
          { code: "DOC_DEC", name: "6. Customs Duty & Tax Declaration", required: true, status: "PENDING", fileUrl: "", fileName: "", uploadDate: null },
          { code: "DOC_TIN", name: "7. TIN & Business License Copy", required: true, status: "UPLOADED", fileUrl: "/uploads/tin_001.pdf", fileName: "TIN_License_Copy.pdf", uploadDate: "2026-03-30" },
          { code: "DOC_INS", name: "8. Insurance Certificate", required: true, status: "UPLOADED", fileUrl: "/uploads/insurance_001.pdf", fileName: "Marine_Insurance.pdf", uploadDate: "2026-03-30" },
          { code: "DOC_QUAL", name: "9. Quality / Inspection Cert (ECA/SONCAP)", required: false, status: "PENDING", fileUrl: "", fileName: "", uploadDate: null },
          { code: "DOC_AUTH", name: "10. Authorization & Support Letter", required: true, status: "UPLOADED", fileUrl: "/uploads/auth_letter.pdf", fileName: "Authorization_Letter.pdf", uploadDate: "2026-03-30" }
        ]
      },
      {
        id: "ABM00247/26",
        bookingRef: "ABM00247/26",
        fullName: "Selamawit Kebede",
        companyName: "Kebede General Trading",
        phone: "0912445566",
        address: "Addis Ababa / Bole / Woreda 02",
        cargoType: "Import Customs Clearing (40ft HQ Container)",
        declarationNo: "DEC-904112",
        blNumber: "EGL-4488219",
        source: "RECEPTION_DESK",
        status: "Approved",
        statusNotes: "All 10 documents verified.",
        createdAt: "2026-03-31T08:30:00Z",
        updatedAt: "2026-03-31T09:00:00Z",
        documents: [
          { code: "DOC_INV", name: "1. Commercial Invoice", required: true, status: "UPLOADED", fileUrl: "/uploads/inv_002.pdf", fileName: "Inv_Selamawit.pdf", uploadDate: "2026-03-31" },
          { code: "DOC_PKG", name: "2. Packing List", required: true, status: "UPLOADED", fileUrl: "/uploads/pkg_002.pdf", fileName: "Pkg_Selamawit.pdf", uploadDate: "2026-03-31" },
          { code: "DOC_BOL", name: "3. Bill of Lading (BL / AWB)", required: true, status: "UPLOADED", fileUrl: "/uploads/bol_002.pdf", fileName: "BL_Evergreen.pdf", uploadDate: "2026-03-31" },
          { code: "DOC_BANK", name: "4. Bank Import Permit & FX Approval", required: true, status: "UPLOADED", fileUrl: "/uploads/bank_002.pdf", fileName: "CBE_FX_Permit.pdf", uploadDate: "2026-03-31" },
          { code: "DOC_COO", name: "5. Certificate of Origin (COO)", required: true, status: "UPLOADED", fileUrl: "/uploads/coo_002.pdf", fileName: "COO_China.pdf", uploadDate: "2026-03-31" },
          { code: "DOC_DEC", name: "6. Customs Duty & Tax Declaration", required: true, status: "UPLOADED", fileUrl: "/uploads/dec_002.pdf", fileName: "Declaration_Form.pdf", uploadDate: "2026-03-31" },
          { code: "DOC_TIN", name: "7. TIN & Business License Copy", required: true, status: "UPLOADED", fileUrl: "/uploads/tin_002.pdf", fileName: "TIN_0109923.pdf", uploadDate: "2026-03-31" },
          { code: "DOC_INS", name: "8. Insurance Certificate", required: true, status: "UPLOADED", fileUrl: "/uploads/ins_002.pdf", fileName: "Nyala_Insurance.pdf", uploadDate: "2026-03-31" },
          { code: "DOC_QUAL", name: "9. Quality / Inspection Cert (ECA/SONCAP)", required: false, status: "UPLOADED", fileUrl: "/uploads/qual_002.pdf", fileName: "ECA_Inspection.pdf", uploadDate: "2026-03-31" },
          { code: "DOC_AUTH", name: "10. Authorization & Support Letter", required: true, status: "UPLOADED", fileUrl: "/uploads/auth_002.pdf", fileName: "Power_Of_Attorney.pdf", uploadDate: "2026-03-31" }
        ]
      }
    ];
    writeDB(db);
  }
}

function findDocTarget(defaultDocs, uDoc, index) {
  if (!uDoc) return null;
  const code = String(uDoc.code || uDoc.id || '').toUpperCase().trim();
  const name = String(uDoc.fileName || uDoc.name || uDoc.title || '').toLowerCase().trim();

  // 1. Direct code match
  let matched = defaultDocs.find(d => d.code === code || (d.code || '').toUpperCase() === code);
  if (matched) return matched;

  // 2. Numeric or prefix match (e.g., "1", "DOC_1", "DOC1")
  if (code) {
    const num = code.replace(/[^0-9]/g, '');
    if (num) {
      const numIdx = parseInt(num, 10) - 1;
      if (numIdx >= 0 && numIdx < defaultDocs.length) return defaultDocs[numIdx];
    }
  }

  // 3. Name keyword matching
  if (name.includes('invoice') || name.includes('inv')) return defaultDocs[0];
  if (name.includes('packing') || name.includes('pkg')) return defaultDocs[1];
  if (name.includes('lading') || name.includes('bol') || name.includes('awb')) return defaultDocs[2];
  if (name.includes('bank') || name.includes('permit') || name.includes('fx')) return defaultDocs[3];
  if (name.includes('origin') || name.includes('coo')) return defaultDocs[4];
  if (name.includes('tax') || name.includes('dec') || name.includes('duty')) return defaultDocs[5];
  if (name.includes('tin') || name.includes('license')) return defaultDocs[6];
  if (name.includes('insurance') || name.includes('ins')) return defaultDocs[7];
  if (name.includes('quality') || name.includes('soncap') || name.includes('eca')) return defaultDocs[8];
  if (name.includes('auth') || name.includes('letter') || name.includes('support')) return defaultDocs[9];

  // 4. Fallback to array index
  if (typeof index === 'number' && index >= 0 && index < defaultDocs.length) {
    return defaultDocs[index];
  }

  return null;
}

function countUploadedDocs(docs) {
  if (!Array.isArray(docs)) return 0;
  return docs.filter(d =>
    (d.status || '').toUpperCase() === 'UPLOADED' ||
    (d.fileUrl && String(d.fileUrl).trim().length > 0) ||
    (d.fileName && String(d.fileName).trim().length > 0)
  ).length;
}

// Live Public Shipment & Cargo Tracking API
app.get('/api/track', (req, res) => {
  const db = readDB();
  const rawQ = String(req.query.q || req.query.query || '').trim();
  const q = rawQ.toLowerCase().replace(/[^a-z0-9]/g, '');

  if (!q) {
    return res.status(400).json({ error: 'Please provide a valid tracking number, B/L, container, or phone number.' });
  }

  const jobs = db.jobs || [];
  const receptions = db.reception || [];

  // Search in ERP Jobs first
  const matchedJob = jobs.find(j => {
    const ref = (j.fileRefNumber || j.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const bl = (j.blNumber || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const cont = (j.containerNumber || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const phone = (j.consignee?.phone || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const name = (j.consignee?.name || '').toLowerCase();

    return ref.includes(q) || bl.includes(q) || cont.includes(q) || (phone && phone.includes(q)) || (name && name.includes(q));
  });

  if (matchedJob) {
    const stage = matchedJob.statusStep || (
      matchedJob.status === 'Opened at Reception' ? 1 :
      matchedJob.status === 'In Transit' ? 2 :
      matchedJob.status === 'At Djibouti Port' ? 3 :
      matchedJob.status === 'eCMS Customs Clearance' ? 4 :
      matchedJob.status === 'Inland Transport' ? 5 : 6
    );

    const docs = matchedJob.documents || [];
    const verifiedCount = docs.filter(d => (d.status || '').toUpperCase() === 'UPLOADED' || d.fileUrl).length || 8;

    return res.json({
      found: true,
      trackingId: matchedJob.fileRefNumber || matchedJob.id,
      blNumber: matchedJob.blNumber || 'ZSN0899042',
      containerNo: matchedJob.containerNumber || 'MSCU4829104',
      carrierName: matchedJob.shippingLine || 'MSC (Mediterranean Shipping Co.)',
      carrierTrackingUrl: matchedJob.containerNumber ? `https://www.msc.com/en/track-a-shipment?trackingNumber=${matchedJob.containerNumber}` : null,
      vesselName: matchedJob.vesselName || 'MSC GULSUN',
      voyageNo: matchedJob.voyageNumber || 'VY-418W',
      clientName: matchedJob.consignee?.name || 'Dawit Bekele',
      companyName: matchedJob.consignee?.name || 'Atlas Industrial Imports PLC',
      originAm: matchedJob.originPort || 'ኒንግቦ፣ ቻይና',
      originEn: matchedJob.originPort || 'Ningbo, China',
      destinationAm: matchedJob.destinationPort || 'ሞጆ ደረቅ ወደብ',
      destinationEn: matchedJob.destinationPort || 'Modjo Dry Port, Ethiopia',
      cargoDescAm: matchedJob.cargoDescription || '1x 40ft ኮንቴይነር · የኢንዱስትሪ ማሽነሪዎች',
      cargoDescEn: matchedJob.cargoDescription || '1x 40ft High Cube Container · Industrial Machinery',
      currentStage: stage,
      etaAm: matchedJob.tillDate ? `Till: ${matchedJob.tillDate}` : 'ከ3 ቀናት በኋላ',
      etaEn: matchedJob.tillDate ? `Till: ${matchedJob.tillDate}` : '3 Days Remaining',
      docsVerified: verifiedCount,
      lastUpdateAm: matchedJob.remarks || `የጉምሩክ (eCMS) ሰነዶች ምርመራ በ${matchedJob.destinationPort || 'ሞጆ ደረቅ ወደብ'} እየተጠናቀቀ ነው`,
      lastUpdateEn: matchedJob.remarks || `eCMS Customs Single Window clearance in progress at ${matchedJob.destinationPort || 'Modjo Dry Port'}`
    });
  }

  // Search in Reception Bookings
  const matchedRec = receptions.find(r => {
    const ref = (r.bookingRef || r.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const bl = (r.blNumber || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const phone = (r.phone || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const name = (r.fullName || '').toLowerCase();

    return ref.includes(q) || (bl && bl.includes(q)) || (phone && phone.includes(q)) || (name && name.includes(q));
  });

  if (matchedRec) {
    const docs = matchedRec.documents || [];
    const verifiedCount = docs.filter(d => (d.status || '').toUpperCase() === 'UPLOADED' || d.fileUrl).length;

    return res.json({
      found: true,
      trackingId: matchedRec.bookingRef || matchedRec.id,
      blNumber: matchedRec.blNumber || 'PENDING-BL',
      containerNo: 'CONTAINER-PENDING',
      carrierName: 'Nohada Logistics & Freight',
      carrierTrackingUrl: null,
      vesselName: 'CARGO VESSEL',
      voyageNo: 'VY-2026',
      clientName: matchedRec.fullName,
      companyName: matchedRec.companyName || matchedRec.fullName,
      originAm: 'ጅቡቲ ወደብ',
      originEn: 'Djibouti Port',
      destinationAm: matchedRec.address || 'አዲስ አበባ ደረቅ ወደብ',
      destinationEn: matchedRec.address || 'Addis Ababa Dry Port',
      cargoDescAm: matchedRec.cargoType || 'ገቢ የጉምሩክ ማስለቀቅ አገልግሎት',
      cargoDescEn: matchedRec.cargoType || 'Import Customs Clearing Service',
      currentStage: matchedRec.status === 'Approved' ? 2 : 1,
      etaAm: 'በምርመራ ላይ',
      etaEn: 'Under Review',
      docsVerified: verifiedCount,
      lastUpdateAm: matchedRec.statusNotes || 'የሪሴፕሽን ቦታ ማስያዝ ተመዝግቧል፤ የሰነዶች ምርመራ በሂደት ላይ ነው።',
      lastUpdateEn: matchedRec.statusNotes || 'Registered at Reception. Awaiting document review.'
    });
  }

  res.status(404).json({ found: false, error: 'Shipment not found' });
});

// Get all reception entries
app.get('/api/reception', (req, res) => {
  const db = readDB();
  initReceptionData(db);
  const { search, status } = req.query;
  let list = db.reception || [];

  if (search) {
    const q = search.toLowerCase();
    list = list.filter(item =>
      (item.fullName || '').toLowerCase().includes(q) ||
      (item.companyName || '').toLowerCase().includes(q) ||
      (item.phone || '').toLowerCase().includes(q) ||
      (item.bookingRef || '').toLowerCase().includes(q) ||
      (item.address || '').toLowerCase().includes(q)
    );
  }

  if (status && status !== 'ALL') {
    list = list.filter(item => (item.status || '').toUpperCase() === status.toUpperCase());
  }

  const enhancedList = list.map(item => {
    const docs = item.documents || [];
    const uploadedCount = countUploadedDocs(docs);
    return {
      ...item,
      uploadedDocCount: uploadedCount,
      totalDocCount: docs.length || 10,
      completionPercent: Math.round((uploadedCount / (docs.length || 10)) * 100)
    };
  });

  res.json(enhancedList);
});

// Create new reception entry (Manual Reception / Client Online Booking)
app.post('/api/reception', (req, res) => {
  const db = readDB();
  initReceptionData(db);

  const { fullName, companyName, phone, address, cargoType, declarationNo, blNumber, source, uploadedDocs } = req.body;

  if (!fullName || !phone || !address) {
    return res.status(400).json({ error: 'Full Name, Phone Number, and Address are required.' });
  }

  const yr = new Date().getFullYear().toString().slice(-2);
  const num = String(db.reception.length + 246).padStart(5, '0');
  const generatedRef = `ABM${num}/${yr}`;
  const newId = generatedRef;

  const defaultDocs = defaultChecklistDocuments();
  if (Array.isArray(uploadedDocs)) {
    uploadedDocs.forEach((uDoc, idx) => {
      const target = findDocTarget(defaultDocs, uDoc, idx);
      if (target) {
        target.status = 'UPLOADED';
        target.fileUrl = uDoc.fileUrl || uDoc.url || uDoc.dataUrl || `/uploads/${uDoc.fileName || target.name.replace(/[^a-zA-Z0-9]/g, '_') + '.pdf'}`;
        target.fileName = uDoc.fileName || uDoc.name || `${target.name}.pdf`;
        target.uploadDate = uDoc.uploadDate || new Date().toISOString().split('T')[0];
      }
    });
  }

  const newEntry = {
    id: newId,
    bookingRef: newId,
    fullName: fullName.trim(),
    companyName: (companyName || '').trim(),
    phone: phone.trim(),
    address: address.trim(),
    cargoType: cargoType || 'Import Customs Clearing',
    declarationNo: (declarationNo || '').trim(),
    blNumber: (blNumber || '').trim(),
    source: source || 'RECEPTION_DESK',
    status: 'Pending',
    statusNotes: 'Registered at Reception. Awaiting document review.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    documents: defaultDocs
  };

  db.reception.unshift(newEntry);
  writeDB(db);

  res.status(201).json({ success: true, message: 'Reception entry created successfully', entry: newEntry });
});

function findReceptionEntryById(dbList, idParam) {
  if (!idParam) return null;
  const cleanId = String(idParam).replace(/-/g, '/').toLowerCase();
  const rawId = String(idParam).toLowerCase();

  return (dbList || []).find(r =>
    (r.id || '').toLowerCase() === cleanId ||
    (r.id || '').toLowerCase() === rawId ||
    (r.id || '').replace(/\//g, '-').toLowerCase() === rawId ||
    (r.bookingRef || '').toLowerCase() === cleanId ||
    (r.bookingRef || '').toLowerCase() === rawId ||
    (r.bookingRef || '').replace(/\//g, '-').toLowerCase() === rawId
  );
}

// Update Reception Entry Status (Pending / Approved / Rejected)
app.put('/api/reception/:id/status', (req, res) => {
  const db = readDB();
  initReceptionData(db);

  const { status, statusNotes } = req.body;
  const entry = findReceptionEntryById(db.reception, req.params.id);

  if (!entry) {
    return res.status(404).json({ error: 'Reception entry not found' });
  }

  if (status) entry.status = status;
  if (statusNotes !== undefined) entry.statusNotes = statusNotes;
  entry.updatedAt = new Date().toISOString();

  writeDB(db);
  res.json({ success: true, message: `Status updated to ${entry.status}`, entry });
});

// Update a specific 10-point document for a reception entry
app.put('/api/reception/:id/document', (req, res) => {
  const db = readDB();
  initReceptionData(db);

  const { docCode, fileUrl, fileName, status } = req.body;
  const entry = findReceptionEntryById(db.reception, req.params.id);

  if (!entry) {
    return res.status(404).json({ error: 'Reception entry not found' });
  }

  let doc = (entry.documents || []).find(d => d.code === docCode || (d.code || '').toUpperCase() === (docCode || '').toUpperCase());
  if (!doc) {
    if (!entry.documents) entry.documents = defaultChecklistDocuments();
    doc = entry.documents.find(d => d.code === docCode || (d.code || '').toUpperCase() === (docCode || '').toUpperCase());
  }

  if (doc) {
    if (fileUrl !== undefined) doc.fileUrl = fileUrl;
    if (fileName !== undefined) doc.fileName = fileName;
    doc.status = status || 'UPLOADED';
    doc.uploadDate = new Date().toISOString().split('T')[0];
    entry.updatedAt = new Date().toISOString();
  }

  writeDB(db);
  res.json({ success: true, message: `Document updated successfully`, entry });
});

// Convert Reception Entry into Blue Job File
app.post('/api/reception/:id/convert-to-job', (req, res) => {
  const db = readDB();
  initReceptionData(db);

  const entry = db.reception.find(r => r.id === req.params.id);
  if (!entry) {
    return res.status(404).json({ error: 'Reception entry not found' });
  }

  const nextJobNum = (db.jobs.length + 245).toString();
  const fileRef = `ABM00${nextJobNum}/26`;

  const newJob = {
    id: `job-${Date.now()}`,
    fileRefNumber: fileRef,
    consignee: {
      name: entry.fullName + (entry.companyName ? ` (${entry.companyName})` : ''),
      phone: entry.phone,
      address: entry.address,
      tin: 'PENDING-TIN',
      customerRep: entry.fullName
    },
    assignedStaff: (req.body && req.body.assignedStaff) ? req.body.assignedStaff : (req.user ? (req.user.displayName || req.user.username) : 'Imran (Director / Admin)'),
    status: 'Opened at Reception',
    statusStep: 1,
    operationPort: 'MOJ',
    blNumber: entry.blNumber || 'PENDING-BL',
    shippingLine: 'Maersk Line',
    originPort: 'Origin Port',
    destinationPort: 'Mojo Dry Port',
    deliveryTerms: 'FOB',
    cargoDescription: entry.cargoType || 'General Cargo',
    packageQty: 100,
    containerNumber: 'PENDING',
    containerType: "1*40' HQ",
    freeDaysRemaining: 15,
    declaration: {
      decRequestDate: new Date().toISOString().split('T')[0],
      decNumber: entry.declarationNo || 'Pending Dec',
      customsTaxTotal: 0
    },
    deposits: [],
    expenses: [],
    documents: entry.documents
  };

  db.jobs.unshift(newJob);
  entry.status = 'Approved';
  entry.statusNotes = `Converted to Blue Job File (${fileRef})`;
  entry.convertedJobId = newJob.id;
  entry.convertedFileRef = fileRef;
  writeDB(db);

  res.json({ success: true, message: `Reception entry converted to Job File ${fileRef}`, job: newJob });
});

// Link/Connect a Reception Booking to an existing Blue Job File
app.put('/api/reception/:id/link-job', (req, res) => {
  const db = readDB();
  initReceptionData(db);

  const entry = findReceptionEntryById(db.reception, req.params.id);
  if (!entry) {
    return res.status(404).json({ error: 'Reception entry not found' });
  }

  const { jobFileRef } = req.body || {};
  if (!jobFileRef) {
    return res.status(400).json({ error: 'Please select or provide a Job File Reference Number.' });
  }

  const cleanJobRef = String(jobFileRef).trim();
  const job = (db.jobs || []).find(j =>
    (j.fileRefNumber || '').toLowerCase() === cleanJobRef.toLowerCase() ||
    (j.fileRefNumber || '').replace(/\//g, '-').toLowerCase() === cleanJobRef.replace(/\//g, '-').toLowerCase()
  );

  entry.convertedFileRef = cleanJobRef;
  if (job) {
    entry.convertedJobId = job.id;
    job.documents = entry.documents || job.documents;
    job.linkedReceptionRef = entry.id;
  } else {
    const newJob = {
      id: cleanJobRef.replace(/\//g, '-'),
      fileRefNumber: cleanJobRef,
      consignee: {
        name: entry.fullName + (entry.companyName ? ` (${entry.companyName})` : ''),
        phone: entry.phone,
        address: entry.address,
        tin: 'PENDING-TIN',
        customerRep: entry.fullName
      },
      assignedStaff: req.user ? (req.user.displayName || req.user.username) : 'Sofia (Operations & Clearing)',
      status: 'Opened at Reception',
      statusStep: 1,
      operationPort: 'MOJ',
      blNumber: entry.blNumber || 'PENDING-BL',
      shippingLine: 'Maersk Line',
      originPort: 'Origin Port',
      destinationPort: 'Mojo Dry Port',
      deliveryTerms: 'FOB',
      cargoDescription: entry.cargoType || 'General Cargo',
      packageQty: 100,
      containerNumber: 'PENDING',
      containerType: "1*40' HQ",
      freeDaysRemaining: 15,
      declaration: {
        decRequestDate: new Date().toISOString().split('T')[0],
        decNumber: entry.declarationNo || 'Pending Dec',
        customsTaxTotal: 0
      },
      deposits: [],
      expenses: [],
      documents: entry.documents
    };
    db.jobs.unshift(newJob);
    entry.convertedJobId = newJob.id;
  }
  entry.updatedAt = new Date().toISOString();

  writeDB(db);
  res.json({ success: true, message: `Connected Reception Booking (${entry.bookingRef}) to Job File ${cleanJobRef}`, entry, job: job || db.jobs[0] });
});

// GET Finance Summary
app.get('/api/finance/summary', (req, res) => {
  const db = readDB();
  const month = req.query.month || new Date().toISOString().slice(0, 7);
  const expenses = db.finance_expenses || [];

  const totalOperatingExpenses = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const invoiceRevenue = 850000;
  const collectedRevenue = 720000;
  const outstandingCustomerCredits = 130000;
  const netProfit = collectedRevenue - totalOperatingExpenses;

  res.json({
    month,
    invoiceCount: 12,
    invoiceRevenue,
    collectedRevenue,
    outstandingCustomerCredits,
    totalOperatingExpenses,
    expenseCount: expenses.length,
    recentExpenses: expenses.slice(0, 5),
    netProfit
  });
});

// GET Expenses List
app.get('/api/finance/expenses', (req, res) => {
  const db = readDB();
  initHrData(db);
  res.json(db.finance_expenses || []);
});

// POST Create Expense
app.post('/api/finance/expenses', (req, res) => {
  const db = readDB();
  initHrData(db);

  const newExp = {
    id: `exp-${Date.now()}`,
    expenseNumber: `EXP-2026-${(db.finance_expenses.length + 1).toString().padStart(3, '0')}`,
    expenseDate: req.body.expenseDate || new Date().toISOString().split('T')[0],
    category: (req.body.category || 'Office Expenses').trim(),
    description: (req.body.description || '').trim(),
    amount: Number(req.body.amount) || 0,
    paymentMethod: req.body.paymentMethod || 'Petty Cash',
    vendor: (req.body.vendor || '').trim()
  };

  db.finance_expenses.unshift(newExp);
  writeDB(db);

  res.status(201).json({ success: true, expense: newExp });
});

// =========================================================================
// MODULE 5: STAFF AUTH, EXECUTIVE REPORTS & REAL EXCEL/CSV IMPORTER
// =========================================================================

const DEFAULT_STAFF_USERS = [
  { username: 'admin', password: process.env.ADMIN_PASSWORD || 'nohada2026', displayName: 'Imran (Director / Admin)', role: 'ADMIN' },
  { username: 'reception', password: process.env.REC_PASSWORD || 'rec2026', displayName: 'Reception Desk Team', role: 'RECEPTION' },
  { username: 'operations', password: process.env.OPS_PASSWORD || 'ops2026', displayName: 'Sofia (Operations & Clearing)', role: 'OPERATIONS' },
  { username: 'hr', password: process.env.HR_PASSWORD || 'hr2026', displayName: 'HR & Workforce Manager', role: 'HR' },
  { username: 'finance', password: process.env.FIN_PASSWORD || 'fin2026', displayName: 'Semira / Hayat (Finance)', role: 'FINANCE' },
  { username: 'transport', password: process.env.TRANS_PASSWORD || 'trans2026', displayName: 'Inland Transport Fleet Team', role: 'TRANSPORT' }
];

const crypto = require('crypto');
const JWT_SECRET = process.env.JWT_SECRET || 'nohada_erp_jwt_secret_key_2026';

function base64urlEncode(str) {
  return Buffer.from(str)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64urlDecode(str) {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  return Buffer.from(str, 'base64').toString('utf8');
}

function signJwt(payload, expiresInSeconds = 86400) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = { ...payload, iat: now, exp: now + expiresInSeconds };

  const encodedHeader = base64urlEncode(JSON.stringify(header));
  const encodedPayload = base64urlEncode(JSON.stringify(fullPayload));

  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest('base64url');

  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

function verifyJwtToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [encodedHeader, encodedPayload, signature] = parts;
  const expectedSignature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest('base64url');

  if (signature !== expectedSignature) return null;

  try {
    const payload = JSON.parse(base64urlDecode(encodedPayload));
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

function jwtMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'] || req.headers['x-access-token'];
  let token = '';
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (typeof authHeader === 'string') {
    token = authHeader;
  }

  if (!token) {
    req.user = null;
    return next();
  }

  const decoded = verifyJwtToken(token);
  if (!decoded) {
    req.user = null;
    return next();
  }

  req.user = decoded;
  next();
}

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  const db = readDB();
  const users = Array.isArray(db.users) && db.users.length > 0 ? db.users : DEFAULT_STAFF_USERS;
  const found = users.find(u =>
    u.username.toLowerCase() === String(username || '').trim().toLowerCase() &&
    u.password === String(password || '')
  );

  if (!found) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  const tokenPayload = {
    username: found.username,
    displayName: found.displayName,
    role: found.role
  };
  const token = signJwt(tokenPayload);

  res.json({
    success: true,
    token,
    user: tokenPayload
  });
});

app.get('/api/auth/me', jwtMiddleware, (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated or token expired' });
  }
  res.json({ success: true, user: req.user });
});

app.post('/api/auth/change-password', (req, res) => {
  const { username, currentPassword, newPassword } = req.body || {};
  if (!username || !currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Username, current password, and new password are required' });
  }
  if (String(newPassword).length < 4) {
    return res.status(400).json({ error: 'New password must be at least 4 characters' });
  }

  const db = readDB();
  if (!Array.isArray(db.users) || db.users.length === 0) {
    db.users = DEFAULT_STAFF_USERS.map(u => ({ ...u }));
  }

  const idx = db.users.findIndex(u =>
    u.username.toLowerCase() === String(username).trim().toLowerCase()
  );
  if (idx === -1) {
    return res.status(404).json({ error: 'User account not found' });
  }
  if (db.users[idx].password !== String(currentPassword)) {
    return res.status(401).json({ error: 'Current password is incorrect' });
  }

  db.users[idx].password = String(newPassword);
  writeDB(db);
  res.json({ success: true, message: 'Password updated successfully' });
});

// =========================================================================
// CUSTOM ROLES & PERMISSIONS MANAGEMENT API
// =========================================================================

const DEFAULT_SYSTEM_ROLES = [
  {
    code: 'ADMIN',
    name: 'Director / Administrator',
    isSystem: true,
    permissions: null // null means full access to all modules
  },
  {
    code: 'RECEPTION',
    name: 'Reception Desk Team',
    isSystem: true,
    permissions: ['nav-dashboard', 'nav-rec-overview', 'nav-rec-new', 'nav-rec-files']
  },
  {
    code: 'OPERATIONS',
    name: 'Operations & Clearing Specialist',
    isSystem: true,
    permissions: ['nav-dashboard', 'nav-jobs', 'nav-newjob', 'nav-cockpit', 'nav-dj', 'nav-tax']
  },
  {
    code: 'HR',
    name: 'HR & Workforce Manager',
    isSystem: true,
    permissions: ['nav-dashboard', 'nav-hr-overview', 'nav-hr-employees', 'nav-hr-contracts', 'nav-hr-grades', 'nav-hr-allowances', 'nav-hr-departments', 'nav-hr-attendance', 'nav-hr-overtime', 'nav-hr-absences', 'nav-hr-leave', 'nav-hr-payroll-batch']
  },
  {
    code: 'FINANCE',
    name: 'Finance & Treasury Officer',
    isSystem: true,
    permissions: ['nav-dashboard', 'nav-finance-overview', 'nav-hr-payroll-batch', 'nav-pettycash', 'nav-cpo', 'nav-clients', 'nav-invoices']
  },
  {
    code: 'TRANSPORT',
    name: 'Inland Transport & Fleet Team',
    isSystem: true,
    permissions: ['nav-dashboard', 'nav-transport', 'nav-newtransport']
  }
];

function initRolesData(db) {
  if (!db.roles || !Array.isArray(db.roles) || db.roles.length === 0) {
    db.roles = DEFAULT_SYSTEM_ROLES;
    writeDB(db);
  }
}

// Get all system & custom roles
app.get('/api/admin/roles', (req, res) => {
  const db = readDB();
  initRolesData(db);
  const roles = db.roles || DEFAULT_SYSTEM_ROLES;
  const users = Array.isArray(db.users) && db.users.length > 0 ? db.users : DEFAULT_STAFF_USERS;

  res.json({
    success: true,
    roles,
    users: users.map(u => ({ username: u.username, displayName: u.displayName, role: u.role }))
  });
});

// Create or update a custom role
app.post('/api/admin/roles', (req, res) => {
  const db = readDB();
  initRolesData(db);

  const { code, name, permissions } = req.body || {};
  if (!code || !name) {
    return res.status(400).json({ error: 'Role code and display name are required.' });
  }

  const cleanCode = String(code).trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
  let role = (db.roles || []).find(r => r.code === cleanCode);

  if (role) {
    if (role.isSystem) {
      return res.status(400).json({ error: 'System roles cannot be modified.' });
    }
    role.name = name.trim();
    role.permissions = Array.isArray(permissions) ? permissions : [];
  } else {
    role = {
      code: cleanCode,
      name: name.trim(),
      isSystem: false,
      permissions: Array.isArray(permissions) ? permissions : []
    };
    db.roles.push(role);
  }

  writeDB(db);
  res.json({ success: true, message: `Role ${role.name} saved successfully`, role });
});

// Delete a custom role
app.delete('/api/admin/roles/:code', (req, res) => {
  const db = readDB();
  initRolesData(db);

  const code = (req.params.code || '').toUpperCase();
  const role = (db.roles || []).find(r => r.code === code);

  if (!role) {
    return res.status(404).json({ error: 'Role not found' });
  }
  if (role.isSystem) {
    return res.status(400).json({ error: 'Built-in system roles cannot be deleted.' });
  }

  db.roles = db.roles.filter(r => r.code !== code);
  writeDB(db);
  res.json({ success: true, message: `Role ${role.name} deleted successfully` });
});

// Create new staff user and assign role
app.post('/api/admin/users', (req, res) => {
  const db = readDB();
  if (!Array.isArray(db.users) || db.users.length === 0) {
    db.users = [...DEFAULT_STAFF_USERS];
  }

  const { username, password, displayName, role } = req.body || {};
  if (!username || !password || !displayName || !role) {
    return res.status(400).json({ error: 'Username, password, display name, and role are required.' });
  }

  const cleanUsername = String(username).trim().toLowerCase();
  const existing = db.users.find(u => u.username.toLowerCase() === cleanUsername);
  if (existing) {
    return res.status(400).json({ error: 'A staff user with this username already exists.' });
  }

  const newUser = {
    username: cleanUsername,
    password: String(password),
    displayName: String(displayName).trim(),
    role: String(role).toUpperCase().trim()
  };

  db.users.push(newUser);
  writeDB(db);

  res.json({ success: true, message: `Staff user ${newUser.displayName} created successfully`, user: { username: newUser.username, displayName: newUser.displayName, role: newUser.role } });
});

// Admin Reset Staff User Password
app.put('/api/admin/users/:username/password', jwtMiddleware, (req, res) => {
  const db = readDB();
  if (!Array.isArray(db.users) || db.users.length === 0) {
    db.users = [...DEFAULT_STAFF_USERS];
  }

  const usernameParam = (req.params.username || '').toLowerCase().trim();
  const { newPassword } = req.body || {};

  if (!newPassword || String(newPassword).trim().length === 0) {
    return res.status(400).json({ error: 'New password is required.' });
  }

  const user = db.users.find(u => u.username.toLowerCase() === usernameParam);
  if (!user) {
    return res.status(404).json({ error: 'Staff user not found.' });
  }

  user.password = String(newPassword).trim();
  writeDB(db);

  res.json({ success: true, message: `Password for ${user.displayName || user.username} updated successfully.` });
});

// =========================================================================
// INTER-OFFICE STAFF MESSENGER & DIRECT CHAT API
// =========================================================================

const DEFAULT_DEMO_CHAT_MESSAGES = [
  {
    id: "msg-1",
    sender: "operations",
    senderName: "Sofia (Operations & Clearing)",
    senderRole: "OPERATIONS",
    recipient: "finance",
    text: "Hi Semira, please verify CPO guarantee for File Ref ABM00240/26 (Bilal Sadik). Demurrage till date is in 3 days.",
    attachment: null,
    createdAt: "2026-03-31T09:15:00Z",
    readBy: ["operations", "finance"]
  },
  {
    id: "msg-2",
    sender: "finance",
    senderName: "Semira / Hayat (Finance)",
    senderRole: "FINANCE",
    recipient: "operations",
    text: "Confirmed! BOA CPO #089421 (1,070,000 ETB) is safely held in bank vault.",
    attachment: null,
    createdAt: "2026-03-31T09:18:00Z",
    readBy: ["finance", "operations"]
  },
  {
    id: "msg-3",
    sender: "admin",
    senderName: "Imran (Director / Admin)",
    senderRole: "ADMIN",
    recipient: "all",
    text: "📢 Good morning team! Please prioritize Mojo container releases today for ABM00245/26.",
    attachment: null,
    createdAt: "2026-03-31T08:00:00Z",
    readBy: ["admin", "operations", "finance", "reception", "hr", "transport"]
  }
];

function initChatData(db) {
  if (!db.chatMessages || !Array.isArray(db.chatMessages) || db.chatMessages.length === 0) {
    db.chatMessages = DEFAULT_DEMO_CHAT_MESSAGES;
    writeDB(db);
  }
}

// Fetch chat message history for active thread
app.get('/api/chat/messages', jwtMiddleware, (req, res) => {
  const db = readDB();
  initChatData(db);

  const currentUser = String(req.query.user || req.user?.username || 'admin').toLowerCase();
  const recipient = String(req.query.recipient || 'all').toLowerCase();

  let messages = db.chatMessages || [];

  if (recipient === 'all' || recipient.startsWith('channel-')) {
    messages = messages.filter(m => (m.recipient || '').toLowerCase() === recipient);
  } else {
    messages = messages.filter(m =>
      (m.sender.toLowerCase() === currentUser && m.recipient.toLowerCase() === recipient) ||
      (m.sender.toLowerCase() === recipient && m.recipient.toLowerCase() === currentUser)
    );
  }

  messages.forEach(m => {
    if (!Array.isArray(m.readBy)) m.readBy = [];
    if (!m.readBy.includes(currentUser)) {
      m.readBy.push(currentUser);
    }
  });

  writeDB(db);
  res.json({ success: true, messages });
});

// Send new message or attachment payload
app.post('/api/chat/send', jwtMiddleware, (req, res) => {
  const db = readDB();
  initChatData(db);

  const { recipient, text, attachment, senderUser: bodySender } = req.body || {};
  const senderUser = bodySender && bodySender.username
    ? bodySender
    : (req.user || { username: 'admin', displayName: 'Imran (Director / Admin)', role: 'ADMIN' });

  if (!text && !attachment) {
    return res.status(400).json({ error: 'Message text or attachment is required.' });
  }

  const cleanSender = String(senderUser.username || 'admin').toLowerCase();

  const newMsg = {
    id: `msg-${Date.now()}`,
    sender: cleanSender,
    senderName: senderUser.displayName || cleanSender,
    senderRole: (senderUser.role || 'ADMIN').toUpperCase(),
    recipient: (recipient || 'all').toLowerCase(),
    text: String(text || '').trim(),
    attachment: attachment || null,
    createdAt: new Date().toISOString(),
    readBy: [cleanSender]
  };

  db.chatMessages.push(newMsg);
  writeDB(db);

  res.status(201).json({ success: true, message: newMsg });
});

// Fetch unread message counts for active staff user
app.get('/api/chat/unread', jwtMiddleware, (req, res) => {
  const db = readDB();
  initChatData(db);

  const currentUser = String(req.query.user || req.user?.username || 'admin').toLowerCase();
  const userList = Array.isArray(db.users) && db.users.length ? db.users : DEFAULT_STAFF_USERS;
  const activeUserObj = userList.find(u => (u.username || '').toLowerCase() === currentUser);
  const activeRole = String(req.query.role || req.user?.role || activeUserObj?.role || '').toUpperCase();
  const messages = db.chatMessages || [];

  const unreadBySender = {};
  let totalUnread = 0;

  messages.forEach(m => {
    const rec = (m.recipient || 'all').toLowerCase();
    const isChannelTarget = rec.startsWith('channel-') && (activeRole === 'ADMIN' || rec === `channel-${activeRole.toLowerCase()}`);
    const isTarget = (rec === 'all' || rec === currentUser || isChannelTarget) && (m.sender || '').toLowerCase() !== currentUser;
    const isUnread = !Array.isArray(m.readBy) || !m.readBy.map(x => String(x).toLowerCase()).includes(currentUser);

    if (isTarget && isUnread) {
      totalUnread++;
      const senderKey = (rec === 'all' || rec.startsWith('channel-')) ? rec : (m.sender || '').toLowerCase();
      unreadBySender[senderKey] = (unreadBySender[senderKey] || 0) + 1;
    }
  });

  res.json({ success: true, unreadCount: totalUnread, unreadBySender });
});

app.get('/api/admin/reports', (req, res) => {
  const db = readDB();
  const jobs = db.jobs || [];
  const petty = db.pettyCash || [];
  const transport = db.transportDispatches || [];

  let totalServiceRevenue = 0;
  let totalClientDeposits = 0;
  let totalJobExpenses = 0;
  let totalClientOutstanding = 0;
  let totalCpoHeld = 0;

  jobs.forEach(j => {
    const depCash = (j.deposits || []).filter(d => d.category === 'OPERATIONAL_CASH').reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const cpoHeld = (j.deposits || []).filter(d => d.category === 'GUARANTEE_CPO' && d.status === 'HELD').reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const exp = (j.expenses || []).reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const svc = Number(j.billing?.serviceChargeEtb || 0) + Number(j.billing?.officeChargeEtb || 0);
    const billed = exp + svc;
    const net = depCash - billed;

    totalServiceRevenue += svc;
    totalClientDeposits += depCash;
    totalJobExpenses += exp;
    totalCpoHeld += cpoHeld;
    if (net < 0) totalClientOutstanding += Math.abs(net);
  });

  let pettyGebi = 0;
  let pettyWochi = 0;
  petty.forEach(p => {
    if ((p.entryType || '').toUpperCase() === 'GEBI') pettyGebi += Number(p.amount) || 0;
    else pettyWochi += Number(p.amount) || 0;
  });

  let totalFreight = 0;
  let totalFreightAdvance = 0;
  transport.forEach(t => {
    totalFreight += Number(t.totalFreightEtb || 0);
    totalFreightAdvance += Number(t.advancePaidEtb || 0);
  });

  const hrPayrollRuns = Array.isArray(db.hr?.payrollRuns) ? db.hr.payrollRuns : [];
  const hrIndividualPayouts = Array.isArray(db.hr?.individualPayouts) ? db.hr.individualPayouts : [];
  let totalHrPayrollPaid = 0;
  let unsyncedPayroll = 0;
  hrPayrollRuns.forEach(r => {
    const net = Number(r.totalNetPay || 0);
    totalHrPayrollPaid += net;
    if (!r.syncedToFinance) unsyncedPayroll += net;
  });
  hrIndividualPayouts.forEach(p => {
    const pay = Number(p.totalPay || 0);
    totalHrPayrollPaid += pay;
    if (!p.syncedToFinance) unsyncedPayroll += pay;
  });

  res.json({
    totalJobs: jobs.length,
    totalServiceRevenue,
    totalClientDeposits,
    totalJobExpenses,
    totalClientOutstanding,
    totalCpoHeld,
    pettyGebi,
    pettyWochi,
    pettyBalance: pettyGebi - pettyWochi,
    totalHrPayrollPaid,
    estimatedNetProfit: totalServiceRevenue - pettyWochi - unsyncedPayroll,
    totalFreight,
    totalFreightAdvance,
    freightBalanceDue: totalFreight - totalFreightAdvance
  });
});

app.post('/api/admin/import', (req, res) => {
  const { targetType, rows } = req.body || {};
  if (!Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({ error: 'No rows provided for import' });
  }

  const db = readDB();
  let importedCount = 0;
  let skippedCount = 0;

  if (targetType === 'JOBS' || targetType === 'DJ') {
    if (!db.jobs) db.jobs = [];
    rows.forEach((r, idx) => {
      const ref = String(r['Company File Ref No.'] || r['FILE REF NO'] || r['FILE REF'] || r['REF / DIV'] || r['REF'] || r.fileRefNumber || '').trim();
      if (!ref) {
        skippedCount++;
        return;
      }
      const existing = db.jobs.find(j => (j.fileRefNumber || '').toLowerCase() === ref.toLowerCase());
      if (existing) {
        if (r['DECL ($)']) {
          if (!existing.djCosts) existing.djCosts = {};
          existing.djCosts.declaration = Number(r['DECL ($)']) || existing.djCosts.declaration || 0;
          existing.djCosts.demurrage = Number(r['DEMURRAGE ($)']) || existing.djCosts.demurrage || 0;
          existing.djCosts.portCharges = Number(r['PORT ($)']) || existing.djCosts.portCharges || 0;
          existing.djCosts.service = Number(r['SERVICE ($)']) || existing.djCosts.service || 0;
          existing.djCosts.agent = Number(r['AGENT ($)']) || existing.djCosts.agent || 0;
        }
        skippedCount++;
        return;
      }

      const div = ref.toUpperCase().startsWith('HALAL') ? 'HALAL' : String(r['Division / Prefix'] || 'ABM').trim();
      const newJob = {
        id: ref.replace(/\//g, '-'),
        fileRefNumber: ref,
        division: div,
        assignedStaff: String(r['Assigned Staff'] || r.assignedStaff || 'Sofia (Operations & Clearing)').trim(),
        consignee: {
          name: String(r['Consignee (Client) Name'] || r['CONSIGNEE'] || r['CLIENT'] || 'Imported Client').trim(),
          tin: String(r['TIN Number'] || r.tin || '').trim(),
          phone: String(r['Phone Number'] || r.phone || '').trim(),
          address: String(r['Client Address'] || r.address || '').trim(),
          customerRep: String(r['Customer Representative'] || '').trim()
        },
        customerName: String(r['Customer Name (If Different)'] || '').trim(),
        djAgent: String(r['Djibouti Transit Agent'] || 'DJIBODDA TRANSIT').trim(),
        operationPort: String(r['Operation Dry Port / Customs Office'] || r['PORT'] || 'MOJ').trim().toUpperCase(),
        status: 'In Transit',
        statusStep: 2,
        openingDate: String(r['File Opening Date'] || new Date().toISOString().split('T')[0]).trim(),
        tillDate: r['TILL DATE'] || r['Till Date'] || null,
        containerNumber: String(r['CONTAINER(S)'] || r.containerNumber || 'PENDING').trim(),
        declaration: {
          decNumber: String(r['Customs Declaration No.'] || r.decNumber || 'Pending Dec').trim(),
          customsTaxTotal: 0
        },
        djCosts: {
          declaration: Number(r['DECL ($)']) || 0,
          demurrage: Number(r['DEMURRAGE ($)']) || 0,
          portCharges: Number(r['PORT ($)']) || 0,
          service: Number(r['SERVICE ($)']) || 0,
          agent: Number(r['AGENT ($)']) || 0
        },
        deposits: [],
        expenses: [],
        importedAt: new Date().toISOString()
      };

      db.jobs.push(newJob);
      importedCount++;
    });
  } else if (targetType === 'PETTY_CASH') {
    if (!db.pettyCash) db.pettyCash = [];
    rows.forEach((r, idx) => {
      const amt = Number(r['AMOUNT (ETB)'] || r.amount || r['WOCHI'] || r['GEBI'] || 0);
      if (amt <= 0) {
        skippedCount++;
        return;
      }
      const typeRaw = String(r['ENTRY TYPE (GEBI/WOCHI)'] || r.entryType || (Number(r['GEBI'] || 0) > 0 ? 'GEBI' : 'WOCHI')).toUpperCase();
      db.pettyCash.unshift({
        id: `pc-imp-${Date.now()}-${idx}`,
        date: String(r['DATE'] || r.date || new Date().toISOString().split('T')[0]).trim(),
        entryType: typeRaw === 'GEBI' ? 'GEBI' : 'WOCHI',
        accountSource: String(r['ACCOUNT SOURCE'] || r.accountSource || 'Abmehut Telebirr').trim(),
        fromPerson: String(r['PAID TO / VENDOR'] || r.fromPerson || '').trim(),
        category: String(r['CATEGORY'] || r.category || (typeRaw === 'GEBI' ? 'Cash In (GEBI)' : 'Office Expense')).trim(),
        description: String(r['DESCRIPTION'] || r.description || 'Imported entry').trim(),
        qty: 1,
        amount: amt,
        linkedJobRef: String(r['LINKED JOB REF'] || r.linkedJobRef || '').trim(),
        createdAt: new Date().toISOString()
      });
      importedCount++;
    });
  } else if (targetType === 'TRANSPORT') {
    if (!db.transportDispatches) db.transportDispatches = [];
    rows.forEach((r, idx) => {
      const plate = String(r['TRUCK PLATE NO'] || r.truckPlate || '').trim();
      const wb = String(r['WAYBILL NO'] || r.waybillNo || '').trim();
      if (!plate && !wb) {
        skippedCount++;
        return;
      }
      db.transportDispatches.push({
        id: String(r['DISPATCH REF'] || `tr-imp-${Date.now()}-${idx}`).trim(),
        waybillNo: wb,
        truckPlate: plate,
        driverName: String(r['DRIVER NAME'] || r.driverName || '').trim(),
        driverPhone: String(r['DRIVER PHONE'] || r.driverPhone || '').trim(),
        route: `${r['ORIGIN'] || 'Djibouti'} -> ${r['DESTINATION'] || 'Mojo'}`,
        dispatchDate: String(r['DISPATCH DATE'] || r.dispatchDate || new Date().toISOString().split('T')[0]).trim(),
        cargoType: String(r['CARGO TYPE'] || 'Container Freight').trim(),
        totalFreightEtb: Number(r['FREIGHT AMOUNT (ETB)'] || r.totalFreightEtb || 0),
        advancePaidEtb: Number(r['ADVANCE PAID (ETB)'] || r.advancePaidEtb || 0),
        status: String(r['STATUS'] || 'IN_TRANSIT').toUpperCase(),
        createdAt: new Date().toISOString()
      });
      importedCount++;
    });
  } else if (targetType === 'INVOICES' || targetType === 'CLIENTS') {
    skippedCount += rows.length;
  } else {
    return res.status(400).json({ error: 'Invalid import targetType' });
  }

  writeDB(db);
  res.json({ success: true, importedCount, skippedCount });
});

// =========================================================================
// REAL-TIME 4-CURRENCY DAILY FX ENGINE (ETB, USD, DJF, CNY)
// =========================================================================

async function getDailyFxRates(forceRefresh = false) {
  const db = readDB();
  const todayKey = new Date().toISOString().split('T')[0];
  const cached = db.fxRates;

  if (!forceRefresh && cached && cached.dateKey === todayKey && cached.rates?.USD && cached.rates?.CNY && cached.rates?.DJF) {
    return cached;
  }

  try {
    const resp = await fetch('https://open.er-api.com/v6/latest/USD', { signal: AbortSignal.timeout(7000) });
    if (resp.ok) {
      const data = await resp.json();
      const r = data.rates || {};
      if (r.ETB && r.CNY && r.DJF) {
        const usdToEtb = Number(r.ETB);
        const cnyToEtb = Number((usdToEtb / Number(r.CNY)).toFixed(4));
        const djfToEtb = Number((usdToEtb / Number(r.DJF)).toFixed(4));
        const fresh = {
          base: 'ETB',
          dateKey: todayKey,
          lastUpdated: new Date().toISOString(),
          source: 'open.er-api.com (Live Daily)',
          rates: {
            ETB: 1,
            USD: Number(usdToEtb.toFixed(4)),
            CNY: cnyToEtb,
            DJF: djfToEtb
          }
        };
        db.fxRates = fresh;
        writeDB(db);
        return fresh;
      }
    }
  } catch (err) {
    console.warn('FX live fetch failed, using fallback:', err.message);
  }

  if (cached && cached.rates) return cached;
  return {
    base: 'ETB',
    dateKey: todayKey,
    lastUpdated: new Date().toISOString(),
    source: 'Fallback Reference Rate',
    rates: { ETB: 1, USD: 126.5, CNY: 17.4, DJF: 0.71 }
  };
}

app.get('/api/fx/rates', async (req, res) => {
  const fx = await getDailyFxRates(false);
  res.json(fx);
});

app.post('/api/fx/refresh', async (req, res) => {
  const fx = await getDailyFxRates(true);
  res.json(fx);
});

// =========================================================================
// ETHIOPIA CUSTOMS TRADE PORTAL HS CODE TARIFF DATABASE & CLASSIFICATION API
// =========================================================================

const ETHIOPIA_CUSTOMS_TARIFF_DATABASE = [
  {
    hsCode: "8471.30.00",
    descriptionAm: "ተንቀሳቃሽ ዲጂታል አውቶማቲክ ዳታ ማቀናበሪያ ማሽኖች (ላፕቶፕ/ፓልምቶፕ)",
    descriptionEn: "Portable digital automatic data processing machines (Laptops/Palmtops)",
    duty: 0,
    excise: 0,
    surtax: 10,
    socialWelfare: 3,
    vat: 15,
    withholding: 3
  },
  {
    hsCode: "8703.80.00",
    descriptionAm: "ለሰው ማጓጓዣ የሚያገለግሉ በኤሌክትሪክ ብቻ የሚሰሩ ተሽከርካሪዎች (EV Electric Motor Vehicles)",
    descriptionEn: "Motor vehicles principally designed for transport of persons powered solely by electric motor (EVs)",
    duty: 0,
    excise: 0,
    surtax: 10,
    socialWelfare: 3,
    vat: 15,
    withholding: 3
  },
  {
    hsCode: "8429.51.00",
    descriptionAm: "ፊት ለፊት ጭነት የሚጭኑ ትራክተሮችና ኤክስካቫተሮች (Front-end loader shovels / Excavators)",
    descriptionEn: "Front-end loader shovels and mechanical excavators for construction & mining",
    duty: 5,
    excise: 0,
    surtax: 10,
    socialWelfare: 3,
    vat: 15,
    withholding: 3
  },
  {
    hsCode: "3926.90.90",
    descriptionAm: "የፕላስቲክ ዕቃዎችና የኢንዱስትሪ መለዋወጫዎች (Articles of plastics & materials of other headings)",
    descriptionEn: "Articles of plastics and articles of other materials of headings 3901 to 3914",
    duty: 30,
    excise: 0,
    surtax: 10,
    socialWelfare: 3,
    vat: 15,
    withholding: 3
  },
  {
    hsCode: "0901.11.00",
    descriptionAm: "ያልተቆላ ቡና (Coffee, not roasted, not decaffeinated for export/import)",
    descriptionEn: "Coffee, not roasted, not decaffeinated",
    duty: 10,
    excise: 0,
    surtax: 10,
    socialWelfare: 3,
    vat: 15,
    withholding: 3
  },
  {
    hsCode: "6203.42.00",
    descriptionAm: "የወንዶችና የኪስ ልብሶች ከጥጥ የተሰሩ (Trousers, bib and brace overalls, breeches of cotton)",
    descriptionEn: "Men's or boys' trousers, bib and brace overalls, breeches and shorts of cotton",
    duty: 35,
    excise: 0,
    surtax: 10,
    socialWelfare: 3,
    vat: 15,
    withholding: 3
  },
  {
    hsCode: "8517.13.00",
    descriptionAm: "ስማርት ፎኖችና የሴሉላር ኔትወርክ ስልኮች (Smartphones & cellular network telephones)",
    descriptionEn: "Smartphones for cellular networks or for other wireless networks",
    duty: 30,
    excise: 10,
    surtax: 10,
    socialWelfare: 3,
    vat: 15,
    withholding: 3
  }
];

// Ethiopia Customs Trade Portal HS Code Search Endpoint
app.get('/api/customs/hs-search', (req, res) => {
  const query = String(req.query.q || req.query.code || '').trim().toLowerCase();
  if (!query) {
    return res.json({ success: true, items: ETHIOPIA_CUSTOMS_TARIFF_DATABASE });
  }

  const cleanQ = query.replace(/[^a-z0-9]/g, '');
  const matches = ETHIOPIA_CUSTOMS_TARIFF_DATABASE.filter(t => {
    const hs = (t.hsCode || '').replace(/[^a-z0-9]/g, '');
    const descEn = (t.descriptionEn || '').toLowerCase();
    const descAm = (t.descriptionAm || '').toLowerCase();
    return hs.includes(cleanQ) || descEn.includes(query) || descAm.includes(query);
  });

  if (matches.length > 0) {
    return res.json({ success: true, count: matches.length, items: matches });
  }

  res.json({
    success: true,
    count: 1,
    items: [{
      hsCode: query.toUpperCase(),
      descriptionAm: "አጠቃላይ የኢንዱስትሪ ገቢ ዕቃ (የኢትዮጵያ ጉምሩክ ኮሚሽን ተመን)",
      descriptionEn: "General Imported Commodity (Ethiopia Customs Standard Tariff)",
      duty: 20,
      excise: 0,
      surtax: 10,
      socialWelfare: 3,
      vat: 15,
      withholding: 3
    }]
  });
});

// =========================================================================
// MODULE 6: HR — CORE, ATTENDANCE, LEAVE & DUAL-PAY PAYROLL ➔ FINANCE
// =========================================================================

function ensureHrCollections(db) {
  if (!db.hr) db.hr = {};
  if (!Array.isArray(db.hr.employees)) db.hr.employees = [];
  if (!Array.isArray(db.hr.contracts)) db.hr.contracts = [];
  if (!Array.isArray(db.hr.departments)) {
    db.hr.departments = [
      { id: 'dep-1', code: 'OPS', name: 'Operations & Customs', headName: '', description: 'Addis / Mojo / Kaliti Customs Clearance' },
      { id: 'dep-2', code: 'DJB', name: 'Djibouti Port', headName: '', description: 'Djibouti Port Transit & Loading' },
      { id: 'dep-3', code: 'TRN', name: 'Inland Transport', headName: '', description: 'Fleet Dispatch & Waybills' },
      { id: 'dep-4', code: 'FIN', name: 'Finance & Treasury', headName: '', description: 'Petty Cash, CPO, Invoicing & Payroll' },
      { id: 'dep-5', code: 'ADM', name: 'Office Admin', headName: '', description: 'Reception & Administration' }
    ];
  }
  if (!Array.isArray(db.hr.grades)) {
    db.hr.grades = [
      { id: 'grd-1', code: 'G-1', title: 'Director / Operations Manager', level: 'Level 1', minSalary: 35000, maxSalary: 80000, annualLeaveDays: 25 },
      { id: 'grd-2', code: 'G-2', title: 'Senior Customs Declarant / Accountant', level: 'Level 2', minSalary: 18000, maxSalary: 35000, annualLeaveDays: 25 },
      { id: 'grd-3', code: 'G-3', title: 'Clearing / Transit Officer', level: 'Level 3', minSalary: 10000, maxSalary: 18000, annualLeaveDays: 20 },
      { id: 'grd-4', code: 'G-4', title: 'Field / Port Commission Worker & Driver', level: 'Level 4', minSalary: 5000, maxSalary: 15000, annualLeaveDays: 20 }
    ];
  }
  if (!Array.isArray(db.hr.allowances)) {
    db.hr.allowances = [
      { id: 'alw-1', name: 'Transport / Fuel Allowance', defaultAmount: 1500, taxable: false },
      { id: 'alw-2', name: 'Mobile / Telebirr Airtime', defaultAmount: 500, taxable: false },
      { id: 'alw-3', name: 'Mojo / Djibouti Field Per Diem', defaultAmount: 3000, taxable: false }
    ];
  }
  if (!Array.isArray(db.hr.attendance)) db.hr.attendance = [];
  if (!Array.isArray(db.hr.overtime)) db.hr.overtime = [];
  if (!Array.isArray(db.hr.absences)) db.hr.absences = [];
  if (!Array.isArray(db.hr.leaveRequests)) db.hr.leaveRequests = [];
  if (!Array.isArray(db.hr.advances)) db.hr.advances = [];
  if (!Array.isArray(db.hr.bonuses)) db.hr.bonuses = [];
  if (!Array.isArray(db.hr.commissions)) db.hr.commissions = [];
  if (!Array.isArray(db.hr.loans)) db.hr.loans = [];
  if (!Array.isArray(db.hr.promotions)) db.hr.promotions = [];
  if (!Array.isArray(db.hr.disciplinary)) db.hr.disciplinary = [];
  if (!Array.isArray(db.hr.resignations)) db.hr.resignations = [];
  if (!Array.isArray(db.hr.severance)) db.hr.severance = [];
  if (!Array.isArray(db.hr.manpower)) db.hr.manpower = [];
  if (!Array.isArray(db.hr.recruitment)) db.hr.recruitment = [];
  if (!Array.isArray(db.hr.payrollRuns)) db.hr.payrollRuns = [];
  if (!Array.isArray(db.hr.individualPayouts)) db.hr.individualPayouts = [];
}

function calcEthiopianIncomeTax(taxable) {
  const t = Number(taxable || 0);
  if (t <= 600) return 0;
  if (t <= 1650) return t * 0.10 - 60;
  if (t <= 3200) return t * 0.15 - 142.5;
  if (t <= 5250) return t * 0.20 - 302.5;
  if (t <= 7800) return t * 0.25 - 565;
  if (t <= 10900) return t * 0.30 - 955;
  return t * 0.35 - 1500;
}

app.get('/api/hr/data', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);

  const today = new Date().toISOString().split('T')[0];
  const in30Days = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
  const activeEmployees = db.hr.employees.filter(e => (e.status || 'ACTIVE').toUpperCase() === 'ACTIVE');
  const salariedEmployees = activeEmployees.filter(e => (e.payType || 'SALARIED').toUpperCase() !== 'COMMISSION').length;
  const commissionEmployees = activeEmployees.filter(e => ['COMMISSION', 'BOTH'].includes((e.payType || '').toUpperCase())).length;
  const activeContracts = db.hr.contracts.filter(c => (c.status || 'ACTIVE').toUpperCase() === 'ACTIVE');
  const expiringContracts = activeContracts.filter(c => c.endDate && c.endDate >= today && c.endDate <= in30Days);
  const totalMonthlyPayroll = activeEmployees
    .filter(e => (e.payType || 'SALARIED').toUpperCase() !== 'COMMISSION')
    .reduce((s, e) => s + Number(e.basicSalary || 0) + Number(e.monthlyAllowance || 0), 0);

  const totalBatchPaid = db.hr.payrollRuns.reduce((s, r) => s + Number(r.totalNetPay || 0), 0);
  const totalIndividualPaid = db.hr.individualPayouts.reduce((s, p) => s + Number(p.amountEtb ?? p.totalPay ?? 0), 0);
  const presentToday = db.hr.attendance.filter(a => a.date === today && ['PRESENT_OFFICE', 'FIELD_PORT'].includes((a.status || '').toUpperCase())).length;
  const lateToday = db.hr.attendance.filter(a => a.date === today && (a.status || '').toUpperCase() === 'LATE').length;
  const absentToday = db.hr.attendance.filter(a => a.date === today && (a.status || '').toUpperCase() === 'ABSENT').length;
  const onLeaveToday = db.hr.attendance.filter(a => a.date === today && (a.status || '').toUpperCase() === 'ON_LEAVE').length;
  const pendingLeaves = db.hr.leaveRequests.filter(l => (l.status || 'PENDING').toUpperCase() === 'PENDING').length;
  const totalOtPay = db.hr.overtime.reduce((s, o) => s + Number(o.otPayEtb || 0), 0);
  const activeAdvancesBalance = db.hr.advances.filter(a => a.status === 'ACTIVE').reduce((s, a) => s + Number(a.remainingBalanceEtb || 0), 0);

  const departmentBreakdown = db.hr.departments.map(d => ({
    ...d,
    employeeCount: activeEmployees.filter(e => (e.department || '').toLowerCase() === (d.name || '').toLowerCase()).length
  }));
  const gradesWithCount = db.hr.grades.map(g => ({
    ...g,
    employeeCount: activeEmployees.filter(e => (e.grade || '').toLowerCase() === (g.code || '').toLowerCase() || (e.grade || '').toLowerCase() === (g.title || '').toLowerCase()).length
  }));

  res.json({
    overview: {
      totalEmployees: db.hr.employees.length,
      activeEmployees: activeEmployees.length,
      salariedEmployees,
      commissionEmployees,
      salariedCount: salariedEmployees,
      commissionCount: commissionEmployees,
      activeContracts: activeContracts.length,
      expiringContractsCount: expiringContracts.length,
      expiringContracts,
      departmentCount: db.hr.departments.length,
      presentToday,
      lateToday,
      absentToday,
      onLeaveToday,
      attendanceCount: db.hr.attendance.length,
      pendingLeaves,
      pendingLeaveCount: pendingLeaves,
      totalMonthlyPayroll,
      totalBatchPaid,
      totalIndividualPaid,
      totalPayrollPaid: totalBatchPaid + totalIndividualPaid,
      totalOtPay,
      activeAdvancesBalance,
      departmentBreakdown
    },
    employees: db.hr.employees,
    contracts: db.hr.contracts,
    departments: departmentBreakdown,
    grades: gradesWithCount,
    allowances: db.hr.allowances,
    attendance: db.hr.attendance,
    overtime: db.hr.overtime,
    absences: db.hr.absences,
    leaveRequests: db.hr.leaveRequests,
    advances: db.hr.advances,
    bonuses: db.hr.bonuses,
    commissions: db.hr.commissions,
    loans: db.hr.loans,
    promotions: db.hr.promotions,
    disciplinary: db.hr.disciplinary,
    resignations: db.hr.resignations,
    severance: db.hr.severance,
    manpower: db.hr.manpower,
    recruitment: db.hr.recruitment,
    payrollRuns: db.hr.payrollRuns,
    individualPayouts: db.hr.individualPayouts
  });
});

app.post('/api/hr/employees', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  if (!b.fullName) return res.status(400).json({ error: 'Employee full name is required' });

  const codeNum = (db.hr.employees.length + 1).toString().padStart(3, '0');
  const emp = {
    id: `emp-${Date.now()}`,
    employeeCode: String(b.employeeCode || `EMP-${codeNum}`).trim(),
    fullName: String(b.fullName).trim(),
    department: String(b.department || 'Operations & Customs').trim(),
    roleTitle: String(b.roleTitle || b.jobTitle || 'Clearing Officer').trim(),
    grade: String(b.grade || 'G-3').trim(),
    employmentType: String(b.employmentType || 'PERMANENT').toUpperCase(),
    payType: String(b.payType || 'SALARIED').toUpperCase(),
    phone: String(b.phone || '').trim(),
    gender: String(b.gender || '').trim(),
    dateOfBirth: String(b.dateOfBirth || '').trim(),
    address: String(b.address || '').trim(),
    nationalId: String(b.nationalId || '').trim(),
    tinNumber: String(b.tinNumber || '').trim(),
    pensionNumber: String(b.pensionNumber || '').trim(),
    annualLeaveEntitlement: Number(b.annualLeaveEntitlement ?? 25),
    taxExempt: Boolean(b.taxExempt),
    pensionExempt: Boolean(b.pensionExempt),
    bankName: String(b.bankName || '').trim(),
    bankAccount: String(b.bankAccount || '').trim(),
    emergencyContact: String(b.emergencyContact || '').trim(),
    emergencyPhone: String(b.emergencyPhone || '').trim(),
    hireDate: b.hireDate || new Date().toISOString().split('T')[0],
    basicSalary: Number(b.basicSalary || 0),
    monthlyAllowance: Number(b.monthlyAllowance || 0),
    commissionPerContainer: Number(b.commissionPerContainer || 0),
    status: String(b.status || 'ACTIVE').toUpperCase()
  };
  db.hr.employees.unshift(emp);
  writeDB(db);
  res.status(201).json({ success: true, employee: emp });
});

app.put('/api/hr/employees/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const emp = db.hr.employees.find(e => e.id === req.params.id);
  if (!emp) return res.status(404).json({ error: 'Employee not found' });
  const b = req.body || {};
  Object.assign(emp, {
    fullName: b.fullName !== undefined ? String(b.fullName).trim() : emp.fullName,
    department: b.department !== undefined ? String(b.department).trim() : emp.department,
    roleTitle: (b.roleTitle ?? b.jobTitle) !== undefined ? String(b.roleTitle ?? b.jobTitle).trim() : emp.roleTitle,
    grade: b.grade !== undefined ? String(b.grade).trim() : emp.grade,
    employmentType: b.employmentType !== undefined ? String(b.employmentType).toUpperCase() : emp.employmentType,
    payType: b.payType !== undefined ? String(b.payType).toUpperCase() : emp.payType,
    phone: b.phone !== undefined ? String(b.phone).trim() : emp.phone,
    gender: b.gender !== undefined ? String(b.gender).trim() : emp.gender,
    dateOfBirth: b.dateOfBirth !== undefined ? String(b.dateOfBirth).trim() : emp.dateOfBirth,
    address: b.address !== undefined ? String(b.address).trim() : emp.address,
    nationalId: b.nationalId !== undefined ? String(b.nationalId).trim() : emp.nationalId,
    tinNumber: b.tinNumber !== undefined ? String(b.tinNumber).trim() : emp.tinNumber,
    pensionNumber: b.pensionNumber !== undefined ? String(b.pensionNumber).trim() : emp.pensionNumber,
    annualLeaveEntitlement: b.annualLeaveEntitlement !== undefined ? Number(b.annualLeaveEntitlement) : emp.annualLeaveEntitlement,
    taxExempt: b.taxExempt !== undefined ? Boolean(b.taxExempt) : emp.taxExempt,
    pensionExempt: b.pensionExempt !== undefined ? Boolean(b.pensionExempt) : emp.pensionExempt,
    bankName: b.bankName !== undefined ? String(b.bankName).trim() : emp.bankName,
    bankAccount: b.bankAccount !== undefined ? String(b.bankAccount).trim() : emp.bankAccount,
    emergencyContact: b.emergencyContact !== undefined ? String(b.emergencyContact).trim() : emp.emergencyContact,
    emergencyPhone: b.emergencyPhone !== undefined ? String(b.emergencyPhone).trim() : emp.emergencyPhone,
    hireDate: b.hireDate !== undefined ? b.hireDate : emp.hireDate,
    basicSalary: b.basicSalary !== undefined ? Number(b.basicSalary) : emp.basicSalary,
    monthlyAllowance: b.monthlyAllowance !== undefined ? Number(b.monthlyAllowance) : emp.monthlyAllowance,
    commissionPerContainer: b.commissionPerContainer !== undefined ? Number(b.commissionPerContainer) : emp.commissionPerContainer,
    status: b.status !== undefined ? String(b.status).toUpperCase() : emp.status
  });
  writeDB(db);
  res.json({ success: true, employee: emp });
});

app.delete('/api/hr/employees/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.employees = db.hr.employees.filter(e => e.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

app.post('/api/hr/contracts', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const { contractNumber, employeeId, employeeName, contractType, startDate, endDate, salaryEtb, status, notes } = req.body || {};
  if (!employeeName) return res.status(400).json({ error: 'Employee name is required' });

  const c = {
    id: `ctr-hr-${Date.now()}`,
    contractNumber: String(contractNumber || `CTR-${String(db.hr.contracts.length + 1).padStart(3, '0')}`).trim(),
    employeeId: String(employeeId || '').trim(),
    employeeName: String(employeeName).trim(),
    contractType: String(contractType || 'Permanent').trim(),
    startDate: startDate || new Date().toISOString().split('T')[0],
    endDate: endDate || '',
    salaryEtb: Number(salaryEtb || 0),
    status: String(status || 'ACTIVE').toUpperCase(),
    notes: String(notes || '').trim()
  };
  db.hr.contracts.unshift(c);
  writeDB(db);
  res.status(201).json({ success: true, contract: c });
});

app.delete('/api/hr/contracts/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.contracts = db.hr.contracts.filter(c => c.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

app.post('/api/hr/grades', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const { code, title, level, minSalary, maxSalary, annualLeaveDays, description } = req.body || {};
  if (!code || !title) return res.status(400).json({ error: 'Grade code and title are required' });

  const g = {
    id: `grd-${Date.now()}`,
    code: String(code).trim(),
    title: String(title).trim(),
    level: String(level || '1').trim(),
    minSalary: Number(minSalary || 0),
    maxSalary: Number(maxSalary || 0),
    annualLeaveDays: Number(annualLeaveDays || 25),
    description: String(description || '').trim()
  };
  db.hr.grades.push(g);
  writeDB(db);
  res.status(201).json({ success: true, grade: g });
});

app.put('/api/hr/grades/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const g = db.hr.grades.find(x => x.id === req.params.id);
  if (!g) return res.status(404).json({ error: 'Grade not found' });
  const b = req.body || {};
  Object.assign(g, {
    code: b.code !== undefined ? String(b.code).trim() : g.code,
    title: b.title !== undefined ? String(b.title).trim() : g.title,
    level: b.level !== undefined ? String(b.level).trim() : g.level,
    minSalary: b.minSalary !== undefined ? Number(b.minSalary) : g.minSalary,
    maxSalary: b.maxSalary !== undefined ? Number(b.maxSalary) : g.maxSalary,
    annualLeaveDays: b.annualLeaveDays !== undefined ? Number(b.annualLeaveDays) : g.annualLeaveDays,
    description: b.description !== undefined ? String(b.description).trim() : g.description
  });
  writeDB(db);
  res.json({ success: true, grade: g });
});

app.delete('/api/hr/grades/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.grades = db.hr.grades.filter(g => g.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

app.post('/api/hr/allowances', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const { code, name, calculationType, defaultAmount, customerName, employeeName, taxable, description } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Allowance name is required' });

  const a = {
    id: `alw-${Date.now()}`,
    code: String(code || String(name).trim().slice(0, 3).toUpperCase()).trim(),
    name: String(name).trim(),
    calculationType: String(calculationType || 'FIXED').toUpperCase(),
    defaultAmount: Number(defaultAmount || 0),
    customerName: String(customerName || '').trim(),
    employeeName: String(employeeName || '').trim(),
    taxable: taxable !== undefined ? Boolean(taxable) : true,
    description: String(description || '').trim()
  };
  db.hr.allowances.push(a);
  writeDB(db);
  res.status(201).json({ success: true, allowance: a });
});

app.delete('/api/hr/allowances/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.allowances = db.hr.allowances.filter(a => a.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// Attendance Management + Barcode Scanner Terminal
app.post('/api/hr/attendance/scan', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const code = String(req.body?.code || '').trim();
  if (!code) return res.status(400).json({ error: 'Scan code or Employee Code is required' });

  const emp = db.hr.employees.find(e =>
    (e.employeeCode || '').toLowerCase() === code.toLowerCase() ||
    (e.fullName || '').toLowerCase() === code.toLowerCase() ||
    e.id === code
  );
  if (!emp) return res.status(404).json({ error: `No employee found matching code "${code}"` });

  const now = new Date();
  const today = now.toISOString().split('T')[0];
  const timeStr = now.toTimeString().slice(0, 5);
  const existing = db.hr.attendance.find(a => a.date === today && (a.employeeId === emp.id || a.employeeName === emp.fullName));

  let action = 'CHECK_IN';
  if (!existing) {
    const isLate = now.getHours() > 9 || (now.getHours() === 9 && now.getMinutes() > 0);
    const rec = {
      id: `att-${Date.now()}`,
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      employeeName: emp.fullName,
      date: today,
      status: isLate ? 'LATE' : 'PRESENT_OFFICE',
      checkIn: timeStr,
      checkOut: '',
      portLocation: emp.department || 'Office',
      notes: 'Barcode Scanner Check-In'
    };
    db.hr.attendance.unshift(rec);
  } else {
    action = 'CHECK_OUT';
    existing.checkOut = timeStr;
  }

  writeDB(db);
  res.json({ success: true, action, time: timeStr, employee: emp });
});

app.post('/api/hr/attendance', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const { employeeId, employeeName, date, status, checkIn, checkOut, location, portLocation, notes } = req.body || {};
  if (!employeeName) return res.status(400).json({ error: 'Employee name is required' });

  const attDate = date || new Date().toISOString().split('T')[0];
  const existingIdx = db.hr.attendance.findIndex(a => a.date === attDate && a.employeeName.toLowerCase() === employeeName.trim().toLowerCase());

  const rec = {
    id: existingIdx >= 0 ? db.hr.attendance[existingIdx].id : `att-${Date.now()}`,
    employeeId: employeeId || '',
    employeeName: String(employeeName).trim(),
    date: attDate,
    status: String(status || 'PRESENT_OFFICE').toUpperCase(),
    checkIn: checkIn || '08:30',
    checkOut: checkOut || '17:30',
    location: String(location || portLocation || 'Addis Office').trim(),
    portLocation: String(location || portLocation || 'Addis Office').trim(),
    notes: String(notes || '').trim()
  };

  if (existingIdx >= 0) db.hr.attendance[existingIdx] = rec;
  else db.hr.attendance.unshift(rec);

  writeDB(db);
  res.status(201).json({ success: true, record: rec });
});

app.delete('/api/hr/attendance/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.attendance = db.hr.attendance.filter(a => a.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// Leave Management
app.post('/api/hr/leave', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const { employeeName, leaveType, startDate, endDate, days, reason } = req.body || {};
  if (!employeeName || !startDate) return res.status(400).json({ error: 'Employee name and start date are required' });

  const lv = {
    id: `lv-${Date.now()}`,
    employeeName: String(employeeName).trim(),
    leaveType: String(leaveType || 'Annual Leave').trim(),
    startDate,
    endDate: endDate || startDate,
    days: Number(days || 1),
    reason: String(reason || '').trim(),
    status: 'PENDING',
    createdAt: new Date().toISOString()
  };
  db.hr.leaveRequests.unshift(lv);
  writeDB(db);
  res.status(201).json({ success: true, leave: lv });
});

app.put('/api/hr/leave/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const lv = db.hr.leaveRequests.find(l => l.id === req.params.id);
  if (!lv) return res.status(404).json({ error: 'Leave request not found' });
  lv.status = String(req.body?.status || 'APPROVED').toUpperCase();
  writeDB(db);
  res.json({ success: true, leave: lv });
});

app.delete('/api/hr/leave/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.leaveRequests = db.hr.leaveRequests.filter(l => l.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// Departments CRUD
app.post('/api/hr/departments/seed-defaults', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const defaults = [
    { id: 'dep-1', code: 'OPS', name: 'Operations & Customs', headName: '', description: 'Addis / Mojo / Kaliti Customs Clearance' },
    { id: 'dep-2', code: 'DJB', name: 'Djibouti Port', headName: '', description: 'Djibouti Port Transit & Loading' },
    { id: 'dep-3', code: 'TRN', name: 'Inland Transport', headName: '', description: 'Fleet Dispatch & Waybills' },
    { id: 'dep-4', code: 'FIN', name: 'Finance & Treasury', headName: '', description: 'Petty Cash, CPO, Invoicing & Payroll' },
    { id: 'dep-5', code: 'ADM', name: 'Office Admin', headName: '', description: 'Reception & Administration' }
  ];
  defaults.forEach(d => {
    if (!db.hr.departments.some(x => (x.name || '').toLowerCase() === d.name.toLowerCase())) {
      db.hr.departments.push(d);
    }
  });
  writeDB(db);
  res.json({ success: true, departments: db.hr.departments });
});

app.post('/api/hr/departments', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const { code, name, headName, description } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Department name is required' });
  const dep = {
    id: `dep-${Date.now()}`,
    code: String(code || String(name).trim().slice(0, 4).toUpperCase()).trim(),
    name: String(name).trim(),
    headName: String(headName || '').trim(),
    description: String(description || '').trim()
  };
  db.hr.departments.unshift(dep);
  writeDB(db);
  res.status(201).json({ success: true, department: dep });
});

app.put('/api/hr/departments/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const d = db.hr.departments.find(x => x.id === req.params.id);
  if (!d) return res.status(404).json({ error: 'Department not found' });
  const b = req.body || {};
  Object.assign(d, {
    code: b.code !== undefined ? String(b.code).trim() : d.code,
    name: b.name !== undefined ? String(b.name).trim() : d.name,
    headName: b.headName !== undefined ? String(b.headName).trim() : d.headName,
    description: b.description !== undefined ? String(b.description).trim() : d.description
  });
  writeDB(db);
  res.json({ success: true, department: d });
});

app.delete('/api/hr/departments/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.departments = db.hr.departments.filter(d => d.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// Overtime (OT) CRUD
app.post('/api/hr/overtime', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const { employeeId, employeeName, date, hours, multiplier, hourlyRate, reason } = req.body || {};
  if (!employeeName) return res.status(400).json({ error: 'Employee is required' });
  const emp = db.hr.employees.find(e => e.id === employeeId || e.fullName === employeeName);
  const baseHourly = Number(hourlyRate || 0) > 0 ? Number(hourlyRate) : ((Number(emp?.basicSalary || 0) / 176) || 100);
  const hrs = Number(hours || 0);
  const mult = Number(multiplier || 1.5);
  const otPayEtb = Math.round(hrs * baseHourly * mult * 100) / 100;
  const ot = {
    id: `ot-${Date.now()}`,
    employeeId: employeeId || emp?.id || '',
    employeeName: String(employeeName).trim(),
    date: date || new Date().toISOString().split('T')[0],
    hours: hrs,
    multiplier: mult,
    hourlyRate: Math.round(baseHourly * 100) / 100,
    otPayEtb,
    status: 'APPROVED',
    reason: String(reason || '').trim()
  };
  db.hr.overtime.unshift(ot);
  writeDB(db);
  res.status(201).json({ success: true, overtime: ot });
});

app.delete('/api/hr/overtime/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.overtime = db.hr.overtime.filter(o => o.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// Absences CRUD
app.post('/api/hr/absences', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const { employeeId, employeeName, date, absenceType, days, deductible, reason } = req.body || {};
  if (!employeeName) return res.status(400).json({ error: 'Employee is required' });
  const abs = {
    id: `abs-${Date.now()}`,
    employeeId: employeeId || '',
    employeeName: String(employeeName).trim(),
    date: date || new Date().toISOString().split('T')[0],
    absenceType: String(absenceType || 'UNEXCUSED').toUpperCase(),
    days: Number(days || 1),
    deductible: deductible !== false,
    reason: String(reason || '').trim()
  };
  db.hr.absences.unshift(abs);
  writeDB(db);
  res.status(201).json({ success: true, absence: abs });
});

app.delete('/api/hr/absences/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.absences = db.hr.absences.filter(a => a.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// Salary Advances CRUD
app.post('/api/hr/advances', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const { employeeId, employeeName, date, amountEtb, monthlyDeductionEtb, accountSource, syncToFinance, reason } = req.body || {};
  if (!employeeName) return res.status(400).json({ error: 'Employee is required' });
  const amt = Number(amountEtb || 0);
  if (amt <= 0) return res.status(400).json({ error: 'Advance amount must be greater than 0' });
  const adv = {
    id: `adv-${Date.now()}`,
    employeeId: employeeId || '',
    employeeName: String(employeeName).trim(),
    date: date || new Date().toISOString().split('T')[0],
    amountEtb: amt,
    monthlyDeductionEtb: Number(monthlyDeductionEtb || amt),
    remainingBalanceEtb: amt,
    status: 'ACTIVE',
    accountSource: accountSource || 'Company Bank / Telebirr',
    syncedToFinance: Boolean(syncToFinance),
    reason: String(reason || '').trim()
  };
  db.hr.advances.unshift(adv);
  if (syncToFinance) {
    if (!Array.isArray(db.pettyCash)) db.pettyCash = [];
    db.pettyCash.unshift({
      id: `pc-adv-${adv.id}`,
      date: adv.date,
      entryType: 'WOCHI',
      accountSource: adv.accountSource,
      fromPerson: '',
      category: 'Staff Salary Advance',
      description: `Salary Advance — ${adv.employeeName}`,
      qty: 1,
      amount: amt,
      linkedJobRef: '',
      nbNote: adv.reason || 'Auto-synced from HR Salary Advance',
      createdAt: new Date().toISOString()
    });
  }
  writeDB(db);
  res.status(201).json({ success: true, advance: adv });
});

app.delete('/api/hr/advances/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.advances = db.hr.advances.filter(a => a.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// Bonuses CRUD
app.post('/api/hr/bonuses', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  if (!b.employeeName) return res.status(400).json({ error: 'Employee is required' });
  const item = {
    id: `bon-${Date.now()}`,
    employeeId: b.employeeId || '',
    employeeName: String(b.employeeName).trim(),
    bonusType: String(b.bonusType || 'PERFORMANCE').toUpperCase(),
    amount: Number(b.amount || 0),
    payrollMonth: b.payrollMonth || new Date().toISOString().slice(0, 7),
    reason: String(b.reason || '').trim(),
    status: 'PENDING'
  };
  db.hr.bonuses.unshift(item);
  writeDB(db);
  res.status(201).json({ success: true, bonus: item });
});
app.put('/api/hr/bonuses/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const item = db.hr.bonuses.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  item.status = String(req.body?.status || 'APPROVED').toUpperCase();
  writeDB(db);
  res.json({ success: true, bonus: item });
});
app.delete('/api/hr/bonuses/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.bonuses = db.hr.bonuses.filter(x => x.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// Collection & Container Commissions CRUD
app.post('/api/hr/commissions', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  if (!b.employeeName) return res.status(400).json({ error: 'Employee is required' });
  const collected = Number(b.collectedAmount || 0);
  const rate = Number(b.commissionRate || 0);
  const commissionAmount = b.commissionAmount !== undefined ? Number(b.commissionAmount) : Math.round((collected * (rate / 100)) * 100) / 100;
  const item = {
    id: `com-${Date.now()}`,
    employeeId: b.employeeId || '',
    employeeName: String(b.employeeName).trim(),
    date: b.date || new Date().toISOString().split('T')[0],
    reference: String(b.reference || '').trim(),
    collectedAmount: collected,
    commissionRate: rate,
    commissionAmount,
    payrollMonth: b.payrollMonth || new Date().toISOString().slice(0, 7),
    notes: String(b.notes || '').trim(),
    status: 'PENDING'
  };
  db.hr.commissions.unshift(item);
  writeDB(db);
  res.status(201).json({ success: true, commission: item });
});
app.put('/api/hr/commissions/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const item = db.hr.commissions.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  item.status = String(req.body?.status || 'APPROVED').toUpperCase();
  writeDB(db);
  res.json({ success: true, commission: item });
});
app.delete('/api/hr/commissions/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.commissions = db.hr.commissions.filter(x => x.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// Staff Loans CRUD
app.post('/api/hr/loans', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  if (!b.employeeName) return res.status(400).json({ error: 'Employee is required' });
  const principal = Number(b.principalAmount || 0);
  const item = {
    id: `loan-${Date.now()}`,
    loanNumber: `LN-${String(db.hr.loans.length + 1).padStart(4, '0')}`,
    employeeId: b.employeeId || '',
    employeeName: String(b.employeeName).trim(),
    principalAmount: principal,
    monthlyDeduction: Number(b.monthlyDeduction || principal),
    remainingBalance: principal,
    startMonth: b.startMonth || new Date().toISOString().slice(0, 7),
    reason: String(b.reason || '').trim(),
    status: 'PENDING'
  };
  db.hr.loans.unshift(item);
  writeDB(db);
  res.status(201).json({ success: true, loan: item });
});
app.put('/api/hr/loans/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const item = db.hr.loans.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  if (req.body?.paymentAmount) {
    const pay = Number(req.body.paymentAmount);
    item.remainingBalance = Math.max(0, Number(item.remainingBalance || 0) - pay);
    if (item.remainingBalance <= 0) item.status = 'PAID';
  }
  if (req.body?.status) item.status = String(req.body.status).toUpperCase();
  writeDB(db);
  res.json({ success: true, loan: item });
});
app.delete('/api/hr/loans/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.loans = db.hr.loans.filter(x => x.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// Promotions & Demotions (auto-updates employee profile!)
app.post('/api/hr/promotions', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  if (!b.employeeName) return res.status(400).json({ error: 'Employee is required' });
  const emp = db.hr.employees.find(e => e.id === b.employeeId || e.fullName === b.employeeName);
  const item = {
    id: `pro-${Date.now()}`,
    employeeId: b.employeeId || emp?.id || '',
    employeeName: String(b.employeeName).trim(),
    changeType: String(b.changeType || 'PROMOTION').toUpperCase(),
    oldTitle: emp?.roleTitle || '',
    newTitle: String(b.newTitle || '').trim(),
    oldSalary: Number(emp?.basicSalary || 0),
    newSalary: Number(b.newSalary || 0),
    effectiveDate: b.effectiveDate || new Date().toISOString().split('T')[0],
    reason: String(b.reason || '').trim()
  };
  if (emp) {
    if (item.newTitle) emp.roleTitle = item.newTitle;
    if (item.newSalary > 0) emp.basicSalary = item.newSalary;
  }
  db.hr.promotions.unshift(item);
  writeDB(db);
  res.status(201).json({ success: true, promotion: item });
});
app.delete('/api/hr/promotions/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.promotions = db.hr.promotions.filter(x => x.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// Disciplinary & Employee Documents
app.post('/api/hr/disciplinary', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  if (!b.employeeName || !b.title) return res.status(400).json({ error: 'Employee and title are required' });
  const item = {
    id: `disc-${Date.now()}`,
    kind: String(b.kind || 'DISCIPLINARY').toUpperCase(),
    employeeId: b.employeeId || '',
    employeeName: String(b.employeeName).trim(),
    recordType: String(b.recordType || 'WARNING').toUpperCase(),
    severity: String(b.severity || 'VERBAL').toUpperCase(),
    incidentDate: b.incidentDate || new Date().toISOString().split('T')[0],
    title: String(b.title).trim(),
    referenceNumber: String(b.referenceNumber || '').trim(),
    expiryDate: b.expiryDate || '',
    actionTaken: String(b.actionTaken || '').trim(),
    description: String(b.description || '').trim()
  };
  db.hr.disciplinary.unshift(item);
  writeDB(db);
  res.status(201).json({ success: true, record: item });
});
app.delete('/api/hr/disciplinary/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.disciplinary = db.hr.disciplinary.filter(x => x.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// Resignations CRUD
app.post('/api/hr/resignations', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  if (!b.employeeName) return res.status(400).json({ error: 'Employee is required' });
  const item = {
    id: `res-${Date.now()}`,
    employeeId: b.employeeId || '',
    employeeName: String(b.employeeName).trim(),
    submittedDate: b.submittedDate || new Date().toISOString().split('T')[0],
    lastWorkingDay: b.lastWorkingDay || '',
    noticeDays: Number(b.noticeDays || 30),
    reason: String(b.reason || '').trim(),
    handoverNotes: String(b.handoverNotes || '').trim(),
    status: 'PENDING'
  };
  db.hr.resignations.unshift(item);
  writeDB(db);
  res.status(201).json({ success: true, resignation: item });
});
app.put('/api/hr/resignations/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const item = db.hr.resignations.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  item.status = String(req.body?.status || 'ACCEPTED').toUpperCase();
  if (item.status === 'ACCEPTED' || item.status === 'COMPLETED') {
    const emp = db.hr.employees.find(e => e.id === item.employeeId || e.fullName === item.employeeName);
    if (emp && item.status === 'COMPLETED') emp.status = 'TERMINATED';
  }
  writeDB(db);
  res.json({ success: true, resignation: item });
});
app.delete('/api/hr/resignations/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.resignations = db.hr.resignations.filter(x => x.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// Severance CRUD
app.post('/api/hr/severance', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  if (!b.employeeName) return res.status(400).json({ error: 'Employee is required' });
  const item = {
    id: `sev-${Date.now()}`,
    employeeId: b.employeeId || '',
    employeeName: String(b.employeeName).trim(),
    exitDate: b.exitDate || new Date().toISOString().split('T')[0],
    amount: Number(b.amount || 0),
    notes: String(b.notes || '').trim(),
    status: 'PENDING'
  };
  db.hr.severance.unshift(item);
  writeDB(db);
  res.status(201).json({ success: true, severance: item });
});
app.put('/api/hr/severance/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const item = db.hr.severance.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  item.status = String(req.body?.status || 'PAID').toUpperCase();
  writeDB(db);
  res.json({ success: true, severance: item });
});
app.delete('/api/hr/severance/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.severance = db.hr.severance.filter(x => x.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// Manpower Requisitions CRUD
app.post('/api/hr/manpower', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  if (!b.jobTitle) return res.status(400).json({ error: 'Job title is required' });
  const item = {
    id: `mpr-${Date.now()}`,
    departmentName: String(b.departmentName || '').trim(),
    jobTitle: String(b.jobTitle).trim(),
    requestedCount: Number(b.requestedCount || 1),
    targetDate: b.targetDate || '',
    priority: String(b.priority || 'NORMAL').toUpperCase(),
    justification: String(b.justification || '').trim(),
    status: 'PENDING'
  };
  db.hr.manpower.unshift(item);
  writeDB(db);
  res.status(201).json({ success: true, requisition: item });
});
app.put('/api/hr/manpower/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const item = db.hr.manpower.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  item.status = String(req.body?.status || 'APPROVED').toUpperCase();
  writeDB(db);
  res.json({ success: true, requisition: item });
});
app.delete('/api/hr/manpower/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.manpower = db.hr.manpower.filter(x => x.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// Recruitment (Postings & Applicants + Convert to Employee)
app.post('/api/hr/recruitment', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const b = req.body || {};
  const item = {
    id: `rec-${Date.now()}`,
    recType: String(b.recType || 'POSTING').toUpperCase(),
    title: String(b.title || b.fullName || '').trim(),
    department: String(b.department || b.jobTitle || '').trim(),
    positions: Number(b.positions || 1),
    deadline: b.deadline || '',
    phone: String(b.phone || '').trim(),
    email: String(b.email || '').trim(),
    experience: String(b.experience || '').trim(),
    stage: String(b.stage || (b.recType === 'APPLICANT' ? 'APPLIED' : 'OPEN')).toUpperCase()
  };
  db.hr.recruitment.unshift(item);
  writeDB(db);
  res.status(201).json({ success: true, item });
});
app.put('/api/hr/recruitment/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const item = db.hr.recruitment.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  item.stage = String(req.body?.stage || 'HIRED').toUpperCase();
  if (req.body?.convertToEmployee && item.recType === 'APPLICANT') {
    const codeNum = (db.hr.employees.length + 1).toString().padStart(3, '0');
    db.hr.employees.unshift({
      id: `emp-${Date.now()}`,
      employeeCode: `EMP-${codeNum}`,
      fullName: item.title,
      department: 'Operations & Customs',
      roleTitle: item.department || 'New Hire',
      grade: 'G-3',
      employmentType: 'PERMANENT',
      payType: 'SALARIED',
      phone: item.phone || '',
      hireDate: new Date().toISOString().split('T')[0],
      basicSalary: 0,
      monthlyAllowance: 0,
      commissionPerContainer: 0,
      status: 'ACTIVE'
    });
  }
  writeDB(db);
  res.json({ success: true, item });
});
app.delete('/api/hr/recruitment/:id', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  db.hr.recruitment = db.hr.recruitment.filter(x => x.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// Batch Payroll (Monthly Salaried Staff with Ethiopian Income Tax + 7%/11% Pension + OT + Bonuses + Loans + Advances + Payslip Items)
app.post('/api/hr/payroll', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const { month, accountSource, deductionsEtb, syncToFinance, notes } = req.body || {};
  const salariedActive = db.hr.employees.filter(e =>
    (e.status || 'ACTIVE').toUpperCase() === 'ACTIVE' &&
    (e.payType || 'SALARIED').toUpperCase() !== 'COMMISSION'
  );
  if (salariedActive.length === 0) {
    return res.status(400).json({ error: 'No active Salaried employees found for Batch Payroll' });
  }

  const runMonth = month || new Date().toISOString().slice(0, 7);
  let totalBasic = 0;
  let totalAllowances = 0;
  let totalOt = 0;
  let totalBonuses = 0;
  let totalIncomeTax = 0;
  let totalEmpPension = 0;
  let totalEmployerPension = 0;
  let totalAdvanceDed = 0;
  const items = [];

  salariedActive.forEach(emp => {
    const basic = Number(emp.basicSalary || 0);
    const allow = Number(emp.monthlyAllowance || 0);
    const empOt = db.hr.overtime
      .filter(o => (o.employeeId === emp.id || o.employeeName === emp.fullName) && String(o.date || '').startsWith(runMonth))
      .reduce((s, o) => s + Number(o.otPayEtb || 0), 0);
    const empBonus = db.hr.bonuses
      .filter(b => b.status === 'APPROVED' && (b.employeeId === emp.id || b.employeeName === emp.fullName) && b.payrollMonth === runMonth)
      .reduce((s, b) => s + Number(b.amount || 0), 0);
    const empAbsDays = db.hr.absences
      .filter(a => (a.employeeId === emp.id || a.employeeName === emp.fullName) && a.deductible !== false && String(a.date || '').startsWith(runMonth))
      .reduce((s, a) => s + Number(a.days || 0), 0);
    const absDed = Math.round(((basic / 30) * empAbsDays) * 100) / 100;

    const taxable = Math.max(0, basic + empOt + empBonus - absDed);
    const tax = emp.taxExempt ? 0 : Math.round(calcEthiopianIncomeTax(taxable) * 100) / 100;
    const pen7 = emp.pensionExempt ? 0 : Math.round(basic * 0.07 * 100) / 100;
    const pen11 = emp.pensionExempt ? 0 : Math.round(basic * 0.11 * 100) / 100;

    let advDed = 0;
    db.hr.advances.filter(a => a.status === 'ACTIVE' && (a.employeeId === emp.id || a.employeeName === emp.fullName)).forEach(adv => {
      const take = Math.min(Number(adv.remainingBalanceEtb || 0), Number(adv.monthlyDeductionEtb || 0));
      advDed += take;
      adv.remainingBalanceEtb = Math.max(0, Number(adv.remainingBalanceEtb || 0) - take);
      if (adv.remainingBalanceEtb <= 0) adv.status = 'SETTLED';
    });
    let loanDed = 0;
    db.hr.loans.filter(l => l.status === 'ACTIVE' && (l.employeeId === emp.id || l.employeeName === emp.fullName)).forEach(ln => {
      const take = Math.min(Number(ln.remainingBalance || 0), Number(ln.monthlyDeduction || 0));
      loanDed += take;
      ln.remainingBalance = Math.max(0, Number(ln.remainingBalance || 0) - take);
      if (ln.remainingBalance <= 0) ln.status = 'PAID';
    });

    const empGross = basic + allow + empOt + empBonus;
    const empDed = Math.round((tax + pen7 + advDed + loanDed + absDed) * 100) / 100;
    const empNet = Math.max(0, Math.round((empGross - empDed) * 100) / 100);

    items.push({
      employeeId: emp.id,
      employeeCode: emp.employeeCode || '',
      fullName: emp.fullName,
      department: emp.department,
      basicSalary: basic,
      allowance: allow,
      overtimePay: empOt,
      bonusPay: empBonus,
      grossPay: empGross,
      incomeTax: tax,
      empPension7: pen7,
      employerPension11: pen11,
      advanceAndLoanDed: advDed + loanDed,
      absenceDed: absDed,
      totalDeductions: empDed,
      netPay: empNet,
      bankAccount: emp.bankAccount || ''
    });

    totalBasic += basic;
    totalAllowances += allow;
    totalOt += empOt;
    totalBonuses += empBonus;
    totalIncomeTax += tax;
    totalEmpPension += pen7;
    totalEmployerPension += pen11;
    totalAdvanceDed += (advDed + loanDed + absDed);
  });

  const totalGross = totalBasic + totalAllowances + totalOt + totalBonuses;
  const extraDed = Number(deductionsEtb || 0);
  const totalDeductions = Math.round((totalIncomeTax + totalEmpPension + totalAdvanceDed + extraDed) * 100) / 100;
  const totalNetPay = Math.max(0, Math.round((totalGross - totalDeductions) * 100) / 100);

  const run = {
    id: `pay-${Date.now()}`,
    payrollNumber: `PAY-${runMonth}-${String(db.hr.payrollRuns.length + 1).padStart(2, '0')}`,
    month: runMonth,
    runDate: new Date().toISOString().split('T')[0],
    employeeCount: salariedActive.length,
    totalBasic,
    totalAllowances,
    totalOt,
    totalBonuses,
    totalGross,
    totalIncomeTax,
    totalEmpPension,
    totalEmployerPension,
    deductionsEtb: totalDeductions,
    totalNetPay,
    accountSource: accountSource || 'Company Bank / Telebirr',
    syncedToFinance: Boolean(syncToFinance),
    notes: String(notes || '').trim(),
    items
  };

  db.hr.payrollRuns.unshift(run);

  if (syncToFinance && totalNetPay > 0) {
    if (!Array.isArray(db.pettyCash)) db.pettyCash = [];
    db.pettyCash.unshift({
      id: `pc-pay-${run.id}`,
      date: run.runDate,
      entryType: 'WOCHI',
      accountSource: run.accountSource,
      fromPerson: '',
      category: 'Staff Salaries (Batch Payroll)',
      description: `Batch Payroll (${run.month}) — ${run.employeeCount} Staff (Tax: ${totalIncomeTax.toFixed(0)}, Pen 7%: ${totalEmpPension.toFixed(0)})`,
      qty: run.employeeCount,
      amount: totalNetPay,
      linkedJobRef: '',
      nbNote: run.notes || 'Auto-synced from HR Batch Payroll',
      createdAt: new Date().toISOString()
    });
  }

  writeDB(db);
  res.status(201).json({ success: true, payrollRun: run });
});

// Individual & Per-Container Commission Payout
app.post('/api/hr/payroll/individual', (req, res) => {
  const db = readDB();
  ensureHrCollections(db);
  const { employeeName, payoutType, jobRef, containerCount, ratePerContainer, amountEtb, totalPay, accountSource, syncToFinance, syncToJobExpenses, notes } = req.body || {};
  if (!employeeName) return res.status(400).json({ error: 'Employee name is required' });

  const qty = Number(containerCount || 1);
  const rate = Number(ratePerContainer || 0);
  const rawAmt = Number(amountEtb ?? totalPay ?? 0);
  const finalAmount = rawAmt > 0 ? rawAmt : (qty * rate);
  if (finalAmount <= 0) return res.status(400).json({ error: 'Payout amount must be greater than 0' });

  const todayStr = new Date().toISOString().split('T')[0];
  const payout = {
    id: `payind-${Date.now()}`,
    date: todayStr,
    payDate: todayStr,
    employeeName: String(employeeName).trim(),
    payoutType: String(payoutType || 'COMMISSION').toUpperCase(),
    jobRef: String(jobRef || '').trim(),
    containerCount: qty,
    ratePerContainer: rate,
    amountEtb: finalAmount,
    totalPay: finalAmount,
    accountSource: accountSource || 'Abmehut Telebirr',
    syncedToFinance: Boolean(syncToFinance),
    syncedToJobExpenses: Boolean(syncToJobExpenses),
    syncedToJobExpense: Boolean(syncToJobExpenses),
    notes: String(notes || '').trim()
  };

  db.hr.individualPayouts.unshift(payout);

  if (syncToFinance) {
    if (!Array.isArray(db.pettyCash)) db.pettyCash = [];
    db.pettyCash.unshift({
      id: `pc-ind-${payout.id}`,
      date: payout.date,
      entryType: 'WOCHI',
      accountSource: payout.accountSource,
      fromPerson: '',
      category: payout.payoutType === 'COMMISSION' ? 'Container Commission (HR)' : 'Individual Salary / Advance',
      description: `${payout.employeeName} — ${payout.payoutType === 'COMMISSION' ? `${qty} Container(s) Commission` : 'Individual Payout'}`,
      qty,
      amount: finalAmount,
      linkedJobRef: payout.jobRef,
      nbNote: payout.notes || 'Auto-synced from HR Individual/Commission',
      createdAt: new Date().toISOString()
    });
  }

  if (syncToJobExpenses && payout.jobRef) {
    const cleanRef = payout.jobRef.toLowerCase();
    const matchedJob = (db.jobs || []).find(j => j.fileRefNumber && (j.fileRefNumber.toLowerCase() === cleanRef || j.fileRefNumber.replace('/', '-').toLowerCase() === cleanRef));
    if (matchedJob) {
      if (!matchedJob.expenses) matchedJob.expenses = [];
      matchedJob.expenses.push({
        id: `exp-hr-${payout.id}`,
        date: payout.date,
        category: 'Clearing Commission',
        description: `Container Commission — ${payout.employeeName} (${qty} ctr)`,
        currency: 'ETB',
        originalAmount: finalAmount,
        exchangeRate: 1,
        amount: finalAmount,
        paidTo: payout.employeeName,
        receiptNo: payout.id,
        containerRef: null,
        attachment: null
      });
    }
  }

  writeDB(db);
  res.status(201).json({ success: true, payout });
});

// Serve Nohada Public Website at / and ERP Login/Dashboard at /Login
const publicSitePath = path.join(__dirname, '../../public-site');
const frontendPath = path.join(__dirname, '../../frontend');

app.use(express.static(publicSitePath, { index: false }));
app.use(express.static(frontendPath, { index: false }));

app.get(['/Login', '/login', '/erp', '/erp/*'], (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// Health Check endpoint for Render/Railway/Docker deployment monitoring
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Nohada ERP API is healthy and running', timestamp: new Date().toISOString() });
});

// Fallback to public website index.html for / and public SPA navigation
app.use((req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'Endpoint not found' });
  }
  res.sendFile(path.join(publicSitePath, 'index.html'));
});

// Bind HTTP server immediately to 0.0.0.0:PORT to pass deployment health checks
const HOST = '0.0.0.0';
const server = app.listen(PORT, HOST, () => {
  console.log(`======================================================`);
  console.log(`🚀 NOHADA TRADING ERP - BACKEND API RUNNING ON ${HOST}:${PORT}`);
  console.log(`🌐 System URL: http://${HOST}:${PORT}`);
  console.log(`📂 Database: Initializing in background...`);
  console.log(`======================================================`);
});

// Run Postgres initialization asynchronously in background without blocking server startup
initPostgres().then(() => {
  console.log(`📂 Database Status: ${pgConnected ? 'PostgreSQL Connected (Railway)' : 'Local File Storage Active (' + DB_PATH + ')'}`);
}).catch(err => {
  console.error('PostgreSQL background init warning:', err.message);
});
