import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';

const DB_PATH = path.join(process.cwd(), 'backend/data/db.json');
const DATABASE_URL = process.env.DATABASE_URL || "postgresql://postgres:ZBXgLFndIQXgmpJgeEMRzzHDMlhLSvoy@switchback.proxy.rlwy.net:33577/railway";

let pgPool: Pool | null = null;
let pgConnected = false;

export function getPgPool(): Pool | null {
  if (!pgPool && DATABASE_URL) {
    try {
      const isInternal = DATABASE_URL.includes('.railway.internal') || DATABASE_URL.includes('localhost');
      pgPool = new Pool({
        connectionString: DATABASE_URL,
        ssl: isInternal ? false : { rejectUnauthorized: false },
        connectionTimeoutMillis: 4000
      });
      pgConnected = true;
    } catch (e) {
      console.warn('PostgreSQL Pool init warning:', e);
      pgPool = null;
      pgConnected = false;
    }
  }
  return pgPool;
}

export function readLocalDb(): any {
  try {
    if (fs.existsSync(DB_PATH)) {
      const content = fs.readFileSync(DB_PATH, 'utf8');
      return JSON.parse(content);
    }
  } catch (e) {
    console.error('Failed to read db.json:', e);
  }
  return { reception: [], jobs: [], pettyCash: [], transportDispatches: [] };
}

export function writeLocalDb(data: any): void {
  try {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (e) {
    console.error('Failed to write db.json:', e);
  }
}
