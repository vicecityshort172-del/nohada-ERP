const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const DB_PATH = path.join(__dirname, '../../data/db.json');
const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:ZBXgLFndIQXgmpJgeEMRzzHDMlhLSvoy@switchback.proxy.rlwy.net:33577/railway';

let pgPool = null;
let pgConnected = false;
let memoryCache = null;

function isPgConnected() {
  return pgConnected;
}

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

    const KNOWN_DEMO_JOB_IDS = ['Amb0212', '2345', 'ABM00240-26', 'ABM00241-26', 'ABM00242-26', 'ABM00243-26', 'ABM00244-26', 'ABM00245-26'];
    const KNOWN_DEMO_REC_REFS = ['ABM00246/26', 'ABM00247/26'];
    const KNOWN_DEMO_REC_NAMES = ['Abebe Bikila', 'Selamawit Kebede'];
    const KNOWN_DEMO_CHAT_IDS = ['msg-1', 'msg-2', 'msg-3'];
    const KNOWN_DEMO_ALERT_IDS = ['alert-1'];
    const KNOWN_DEMO_REM_PREFIXES = ['rem-elec-', 'rem-rent-', 'rem-wifi-', 'rem-sal-'];
    const KNOWN_DEMO_REM_NOTES = [
      'Monthly office electricity bill reminder',
      'Monthly office rent payment reminder',
      'Monthly office broadband internet bill',
      'Monthly payroll run & salary transfer reminder'
    ];
    const KNOWN_DEMO_GRADE_IDS = ['grd-1', 'grd-2', 'grd-3', 'grd-4', 'grd-5'];
    const KNOWN_DEMO_GRADE_TITLES = [
      'Director / Operations Manager',
      'Director / Department Head',
      'Senior Customs Declarant / Accountant',
      'Senior Officer / Team Lead',
      'Clearing / Transit Officer',
      'Clearing / Operations Officer',
      'Field / Port Commission Worker & Driver',
      'Junior / Admin Staff',
      'Field / Commission Agent'
    ];
    const KNOWN_DEMO_ALLOW_IDS = ['alw-1', 'alw-2', 'alw-3'];

    function stripKnownDemoData(state) {
      if (!state || typeof state !== 'object') return false;
      let changed = false;
      if (Array.isArray(state.jobs)) {
        const nextJobs = state.jobs.filter(j => !KNOWN_DEMO_JOB_IDS.includes(j.id));
        if (nextJobs.length !== state.jobs.length) {
          state.jobs = nextJobs;
          changed = true;
        }
      }
      if (Array.isArray(state.reception)) {
        const nextRec = state.reception.filter(r =>
          !(KNOWN_DEMO_REC_REFS.includes(r.bookingRef || r.id) && KNOWN_DEMO_REC_NAMES.includes(r.fullName))
        );
        if (nextRec.length !== state.reception.length) {
          state.reception = nextRec;
          changed = true;
        }
      }
      if (Array.isArray(state.chatMessages)) {
        const nextChat = state.chatMessages.filter(m => !KNOWN_DEMO_CHAT_IDS.includes(m.id));
        if (nextChat.length !== state.chatMessages.length) {
          state.chatMessages = nextChat;
          changed = true;
        }
      }
      if (Array.isArray(state.demurrageAlerts)) {
        const nextAlerts = state.demurrageAlerts.filter(a => !KNOWN_DEMO_ALERT_IDS.includes(a.id));
        if (nextAlerts.length !== state.demurrageAlerts.length) {
          state.demurrageAlerts = nextAlerts;
          changed = true;
        }
      }
      if (Array.isArray(state.reminders)) {
        const nextRem = state.reminders.filter(r => {
          const id = String(r.id || '');
          const isSeedId = KNOWN_DEMO_REM_PREFIXES.some(p => id.startsWith(p));
          const isSeedNote = KNOWN_DEMO_REM_NOTES.includes(String(r.notes || '').trim());
          return !(isSeedId || isSeedNote);
        });
        if (nextRem.length !== state.reminders.length) {
          state.reminders = nextRem;
          changed = true;
        }
      }
      if (state.hr && Array.isArray(state.hr.grades)) {
        const nextGrades = state.hr.grades.filter(g =>
          !(KNOWN_DEMO_GRADE_IDS.includes(g.id) && KNOWN_DEMO_GRADE_TITLES.includes(String(g.title || '').trim()))
        );
        if (nextGrades.length !== state.hr.grades.length) {
          state.hr.grades = nextGrades;
          changed = true;
        }
      }
      if (state.hr && Array.isArray(state.hr.allowances)) {
        const nextAllow = state.hr.allowances.filter(a => !KNOWN_DEMO_ALLOW_IDS.includes(a.id));
        if (nextAllow.length !== state.hr.allowances.length) {
          state.hr.allowances = nextAllow;
          changed = true;
        }
      }
      if (state.taxEstimatorDefaults && (Array.isArray(state.taxEstimatorDefaults) ? state.taxEstimatorDefaults.length > 0 : Object.keys(state.taxEstimatorDefaults).length > 0)) {
        state.taxEstimatorDefaults = [];
        changed = true;
      }
      if (state.stats && Object.keys(state.stats).length > 0) {
        state.stats = {};
        changed = true;
      }
      return changed;
    }

    const res = await pgPool.query('SELECT data FROM erp_state WHERE id = 1');
    if (res.rows.length === 0) {
      let initialData = { jobs: [], reception: [], pettyCash: [], transportDispatches: [], chatMessages: [], stats: {}, demurrageAlerts: [], taxEstimatorDefaults: [] };
      try {
        initialData = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
      } catch (e) {}
      stripKnownDemoData(initialData);
      await pgPool.query('INSERT INTO erp_state (id, data) VALUES (1, $1)', [JSON.stringify(initialData)]);
      memoryCache = initialData;
      console.log('✅ PostgreSQL connected & initialized with clean ERP state!');
    } else {
      const loaded = res.rows[0].data || {};
      const cleaned = stripKnownDemoData(loaded);
      if (cleaned) {
        await pgPool.query('UPDATE erp_state SET data = $1, updated_at = NOW() WHERE id = 1', [JSON.stringify(loaded)]);
        for (const tbl of ['job_containers', 'job_items', 'expenses']) {
          try { await pgPool.query(`DELETE FROM ${tbl} WHERE job_id = ANY($1::text[])`, [KNOWN_DEMO_JOB_IDS]); } catch (e) {}
        }
        try { await pgPool.query('DELETE FROM jobs WHERE id = ANY($1::text[])', [KNOWN_DEMO_JOB_IDS]); } catch (e) {}
        try { await pgPool.query('DELETE FROM reception WHERE id = ANY($1::text[]) AND full_name = ANY($2::text[])', [KNOWN_DEMO_REC_REFS, KNOWN_DEMO_REC_NAMES]); } catch (e) {}
        console.log('🧹 Removed legacy demo records from PostgreSQL (real user data preserved).');
      }
      memoryCache = loaded;
      console.log('✅ PostgreSQL connected! Live ERP state loaded from PostgreSQL.');
    }
    pgConnected = true;
  } catch (err) {
    console.warn('ℹ️ PostgreSQL not reachable (using local db.json fallback):', err.message);
    pgPool = null;
    pgConnected = false;
  }
}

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
    await pgPool.query(
      'INSERT INTO erp_state (id, data, updated_at) VALUES (1, $1, NOW()) ON CONFLICT (id) DO UPDATE SET data = $1, updated_at = NOW()',
      [JSON.stringify(data)]
    );

    const parseDate = (d) => (d && !isNaN(Date.parse(d))) ? new Date(d) : null;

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

function writeDB(data) {
  memoryCache = data;
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (error) {
    console.error('Error writing db.json:', error);
  }

  if (pgPool && pgConnected) {
    syncRelationalTables(data).catch(err => {
      console.error('Error persisting to PostgreSQL:', err.message);
    });
  }

  return true;
}

module.exports = {
  DB_PATH,
  initPostgres,
  readDB,
  writeDB,
  isPgConnected
};
