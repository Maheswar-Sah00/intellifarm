import { Pool } from 'pg';
import { dbConfig } from './config';

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    pool = new Pool(dbConfig);
    
    // Handle pool errors
    pool.on('error', (err) => {
      console.error('Unexpected error on idle client', err);
      process.exit(-1);
    });
  }
  
  return pool;
}

export async function query(text: string, params?: any[]) {
  const pool = getPool();
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('Executed query', { text, duration, rows: res.rowCount });
    return res;
  } catch (error: any) {
    // Suppress logging for expected database errors (database doesn't exist, table doesn't exist)
    // These are handled gracefully by API routes with fallbacks
    if (error?.code === '3D000' || error?.code === '42P01' || error?.message?.includes('does not exist')) {
      // Silently throw - let the caller handle it
      throw error;
    }
    // Log unexpected errors
    console.error('Query error', { text, error });
    throw error;
  }
}

export async function getClient() {
  const pool = getPool();
  return await pool.connect();
}

export async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
