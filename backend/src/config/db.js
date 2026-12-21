import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: env.dbSsl ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 20000,
});

// Log unexpected errors on idle clients so they never silently crash the app.
pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err.message);
});

/**
 * Runs a parameterized SQL query using the shared connection pool.
 * Always pass values via `params` ($1, $2, ...) to prevent SQL injection.
 */
export async function query(text, params = []) {
  return pool.query(text, params);
}

/**
 * Verifies database connectivity and returns the database server timestamp.
 */
export async function testConnection() {
  const result = await pool.query('SELECT NOW() AS now, current_database() AS database');
  return result.rows[0];
}
