const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../data/db.json');
const DATABASE_URL = process.env.DATABASE_URL || "postgresql://postgres:ZBXgLFndIQXgmpJgeEMRzzHDMlhLSvoy@switchback.proxy.rlwy.net:33577/railway";

async function runMigration() {
  const isInternal = DATABASE_URL.includes('.railway.internal') || DATABASE_URL.includes('localhost');
  const pool = new Pool({
    connectionString: DATABASE_URL,
    ssl: isInternal ? false : { rejectUnauthorized: false },
    connectionTimeoutMillis: 5000
  });

  try {
    console.log('🔄 Connecting to PostgreSQL to merge and create all tables...');
    let data = { company: {}, stats: {}, demurrageAlerts: [], jobs: [] };
    if (fs.existsSync(DB_PATH)) {
      data = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    }

    // 1. Create all relational tables
    await pool.query(`
      -- Company Table
      CREATE TABLE IF NOT EXISTS company_info (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255),
        system_title VARCHAR(255),
        location TEXT,
        phone VARCHAR(100),
        tin VARCHAR(50),
        active_staff VARCHAR(100)
      );

      -- Stats Table
      CREATE TABLE IF NOT EXISTS erp_stats (
        id SERIAL PRIMARY KEY,
        active_job_files INT DEFAULT 0,
        active_count INT DEFAULT 0,
        cleared_count INT DEFAULT 0,
        total_cpo_guarantees NUMERIC(15,2) DEFAULT 0,
        cpo_held_count INT DEFAULT 0,
        cpo_returned_count INT DEFAULT 0,
        containers_in_transit INT DEFAULT 0,
        transit_mojo INT DEFAULT 0,
        transit_kality INT DEFAULT 0,
        transit_djibouti INT DEFAULT 0,
        transit_naz INT DEFAULT 0,
        total_disbursed NUMERIC(15,2) DEFAULT 0,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Jobs Table
      CREATE TABLE IF NOT EXISTS jobs (
        id VARCHAR(100) PRIMARY KEY,
        file_ref_number VARCHAR(100) NOT NULL,
        office_code VARCHAR(30),
        dj_agent VARCHAR(100),
        consignee_name VARCHAR(255),
        customer_name VARCHAR(255),
        consignee_tin VARCHAR(50),
        consignee_phone VARCHAR(50),
        consignee_address TEXT,
        declarant_name VARCHAR(255),
        exporter_name VARCHAR(255),
        assigned_staff VARCHAR(100),
        status VARCHAR(50),
        status_step INT DEFAULT 1,
        operation_port VARCHAR(50),
        bl_number VARCHAR(100),
        permit_no VARCHAR(100),
        mark VARCHAR(100),
        shipping_line VARCHAR(100),
        vessel_name VARCHAR(100),
        voyage_number VARCHAR(50),
        origin_port VARCHAR(100),
        destination_port VARCHAR(100),
        delivery_terms VARCHAR(50),
        cargo_description TEXT,
        package_qty INT,
        package_type VARCHAR(100),
        gross_weight_kg NUMERIC(10,2),
        tare_weight_kg NUMERIC(10,2),
        cbm NUMERIC(10,2),
        container_number VARCHAR(100),
        container_type VARCHAR(50),
        seal_number VARCHAR(100),
        free_days_remaining INT,
        opening_date DATE,
        arrival_date DATE,
        till_date DATE,
        assessment_date DATE,
        dj_inv_date DATE,
        exchange_rate NUMERIC(10,4),
        division VARCHAR(30) DEFAULT 'ABM',
        container_opening_no VARCHAR(100),
        finalised_year INT,
        transport_doct VARCHAR(255),
        remarks TEXT,
        declaration_data JSONB,
        containers_data JSONB,
        items_data JSONB,
        dj_costs JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        raw_data JSONB
      );

      -- Job Containers Table (Multi-Container Support)
      CREATE TABLE IF NOT EXISTS job_containers (
        id VARCHAR(100) PRIMARY KEY,
        job_id VARCHAR(100),
        file_ref VARCHAR(100),
        container_number VARCHAR(100) NOT NULL,
        container_type VARCHAR(50),
        seal_number VARCHAR(100),
        container_opening_no VARCHAR(100),
        arrival_date DATE,
        till_date DATE,
        free_days INT DEFAULT 14,
        empty_returned BOOLEAN DEFAULT FALSE,
        return_date DATE,
        interchange_receipt VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Job Declaration Items Table (HS Code & Tax Breakdown per Item)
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

      -- Deposits / CPO Guarantees Table
      CREATE TABLE IF NOT EXISTS deposits (
        id VARCHAR(100) PRIMARY KEY,
        job_id VARCHAR(100),
        file_ref VARCHAR(100),
        date DATE,
        amount NUMERIC(15,2) NOT NULL,
        type VARCHAR(100),
        bank VARCHAR(100),
        category VARCHAR(100),
        purpose TEXT,
        status VARCHAR(50),
        returned_to VARCHAR(255),
        return_date DATE,
        remarks TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Expenses / Disbursements Table (Multi-Currency Support)
      CREATE TABLE IF NOT EXISTS expenses (
        id VARCHAR(100) PRIMARY KEY,
        job_id VARCHAR(100),
        file_ref VARCHAR(100),
        date DATE,
        category VARCHAR(100),
        description TEXT,
        currency VARCHAR(10) DEFAULT 'ETB',
        original_amount NUMERIC(15,2),
        exchange_rate NUMERIC(10,4) DEFAULT 1,
        amount NUMERIC(15,2) NOT NULL,
        paid_to VARCHAR(255),
        receipt_no VARCHAR(100),
        container_ref VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Demurrage Alerts Table
      CREATE TABLE IF NOT EXISTS demurrage_alerts (
        id VARCHAR(100) PRIMARY KEY,
        file_ref VARCHAR(100),
        container VARCHAR(100),
        consignee VARCHAR(255),
        port VARCHAR(100),
        free_days_remaining INT,
        status VARCHAR(50),
        message TEXT
      );

      -- Master State Table for seamless sync
      CREATE TABLE IF NOT EXISTS erp_state (
        id INT PRIMARY KEY DEFAULT 1,
        data JSONB NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Module 2: Office Petty Cash Table (GEBI / WOCHI - Telebirr & Cash Box)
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

      -- Module 3: Inland Transport & Fleet Dispatch Table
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

      -- Safe schema evolution for existing tables
      ALTER TABLE erp_stats ADD COLUMN IF NOT EXISTS transit_naz INT DEFAULT 0;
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
    console.log('✅ Structured PostgreSQL tables created & migrated (jobs, job_containers, job_items, deposits, expenses, demurrage_alerts, erp_stats, company_info, erp_state)!');

    // 2. Populate company_info
    await pool.query('DELETE FROM company_info');
    if (data.company) {
      await pool.query(
        'INSERT INTO company_info (name, system_title, location, phone, tin, active_staff) VALUES ($1,$2,$3,$4,$5,$6)',
        [data.company.name, data.company.systemTitle, data.company.location, data.company.phone, data.company.tin, data.company.activeStaff]
      );
    }

    // 3. Populate erp_stats
    await pool.query('DELETE FROM erp_stats');
    if (data.stats) {
      const s = data.stats;
      await pool.query(
        `INSERT INTO erp_stats (active_job_files, active_count, cleared_count, total_cpo_guarantees, cpo_held_count, cpo_returned_count, containers_in_transit, transit_mojo, transit_kality, transit_djibouti, total_disbursed)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [s.activeJobFiles, s.activeCount, s.clearedCount, s.totalCpoGuarantees, s.cpoHeldCount, s.cpoReturnedCount, s.containersInTransit, s.transitMojo, s.transitKality, s.transitDjibouti, s.totalDisbursed]
      );
    }

    // 4. Populate Demurrage Alerts
    await pool.query('DELETE FROM demurrage_alerts');
    if (Array.isArray(data.demurrageAlerts)) {
      for (const a of data.demurrageAlerts) {
        await pool.query(
          'INSERT INTO demurrage_alerts (id, file_ref, container, consignee, port, free_days_remaining, status, message) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
          [a.id, a.fileRef, a.container, a.consignee, a.port, a.freeDaysRemaining, a.status, a.message]
        );
      }
    }

    // 5. Populate Jobs, Containers, Items, Deposits, Expenses
    await pool.query('DELETE FROM job_items');
    await pool.query('DELETE FROM job_containers');
    await pool.query('DELETE FROM expenses');
    await pool.query('DELETE FROM deposits');
    await pool.query('DELETE FROM jobs');

    if (Array.isArray(data.jobs)) {
      for (const j of data.jobs) {
        const parseDate = (d) => (d && !isNaN(Date.parse(d))) ? new Date(d) : null;
        await pool.query(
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
          )`,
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

        // Containers
        const containersList = Array.isArray(j.containers) && j.containers.length > 0
          ? j.containers
          : (j.containerNumber ? [{
              id: `ctr-${j.id}-1`,
              containerNumber: j.containerNumber,
              containerType: j.containerType || "1*20' GP",
              sealNumber: j.sealNumber || null,
              arrivalDate: j.arrivalDate || null,
              freeDays: j.freeDaysRemaining || 14,
              emptyReturned: false
            }] : []);

        for (const c of containersList) {
          await pool.query(
            `INSERT INTO job_containers (id, job_id, file_ref, container_number, container_type, seal_number, arrival_date, free_days, empty_returned, return_date, interchange_receipt)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
            [c.id || `ctr-${j.id}-${c.containerNumber}`, j.id, j.fileRefNumber || j.id, c.containerNumber, c.containerType, c.sealNumber, parseDate(c.arrivalDate), c.freeDays || 14, !!c.emptyReturned, parseDate(c.returnDate), c.interchangeReceipt || null]
          );
        }

        // Declaration Items
        if (Array.isArray(j.items)) {
          for (let idx = 0; idx < j.items.length; idx++) {
            const it = j.items[idx];
            await pool.query(
              `INSERT INTO job_items (id, job_id, file_ref, item_no, hs_code, description, origin_country, qty, unit, net_mass_kg, gross_mass_kg, fob_usd, freight_etb, insurance_etb, other_costs_etb, dpv_etb, duty_rate, excise_rate, surtax_rate, social_rate, vat_rate, wht_rate, total_tax_etb)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)`,
              [it.id || `itm-${j.id}-${idx + 1}`, j.id, j.fileRefNumber || j.id, it.itemNo || idx + 1, it.hsCode || null, it.description || null, it.originCountry || 'CN', it.qty || 0, it.unit || 'UNT', it.netMassKg || 0, it.grossMassKg || 0, it.fobUsd || 0, it.freightEtb || 0, it.insuranceEtb || 0, it.otherCostsEtb || 0, it.dpvEtb || 0, it.dutyRate || 0, it.exciseRate || 0, it.surtaxRate || 0, it.socialRate || 0, it.vatRate || 15, it.whtRate || 3, it.totalTaxEtb || 0]
            );
          }
        }

        // Deposits
        if (Array.isArray(j.deposits)) {
          for (const dep of j.deposits) {
            await pool.query(
              `INSERT INTO deposits (id, job_id, file_ref, date, amount, type, bank, category, purpose, status, returned_to, return_date, remarks)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
              [dep.id, j.id, j.fileRefNumber || j.id, parseDate(dep.date), dep.amount, dep.type, dep.bank, dep.category, dep.purpose, dep.status, dep.returnedTo, parseDate(dep.returnDate), dep.remarks]
            );
          }
        }

        // Expenses
        if (Array.isArray(j.expenses)) {
          for (const exp of j.expenses) {
            await pool.query(
              `INSERT INTO expenses (id, job_id, file_ref, date, category, description, currency, original_amount, exchange_rate, amount, paid_to, receipt_no, container_ref)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
              [exp.id, j.id, j.fileRefNumber || j.id, parseDate(exp.date), exp.category, exp.description, exp.currency || 'ETB', exp.originalAmount ?? exp.amount, exp.exchangeRate || 1, exp.amount, exp.paidTo, exp.receiptNo, exp.containerRef || null]
            );
          }
        }
      }
    }

    // 6. Ensure erp_state is also synced
    await pool.query(
      `INSERT INTO erp_state (id, data, updated_at) 
       VALUES (1, $1, CURRENT_TIMESTAMP)
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP`,
      [JSON.stringify(data)]
    );

    console.log('✅ ALL tables merged, synced & populated in PostgreSQL!');
    
    // Summary
    const jobsCount = await pool.query('SELECT count(*) FROM jobs');
    const depositsCount = await pool.query('SELECT count(*) FROM deposits');
    const expensesCount = await pool.query('SELECT count(*) FROM expenses');
    const alertsCount = await pool.query('SELECT count(*) FROM demurrage_alerts');
    
    console.log(`📊 Current Counts:`);
    console.log(`   - Jobs: ${jobsCount.rows[0].count}`);
    console.log(`   - Deposits / CPO: ${depositsCount.rows[0].count}`);
    console.log(`   - Expenses: ${expensesCount.rows[0].count}`);
    console.log(`   - Demurrage Alerts: ${alertsCount.rows[0].count}`);

    await pool.end();
    return true;
  } catch (err) {
    console.error('❌ Migration error:', err);
    await pool.end();
    throw err;
  }
}

if (require.main === module) {
  runMigration();
}

module.exports = { runMigration };
