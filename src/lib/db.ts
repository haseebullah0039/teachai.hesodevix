import 'server-only';
import mysql, { type Pool, type PoolConnection, type ResultSetHeader } from 'mysql2/promise';
import { randomUUID } from 'crypto';

declare global { var __tai_pool: Pool | undefined; }
/** Pool shared across hot reloads. All DATETIME values are UTC; they are returned as ISO strings and TINYINT(1) as booleans. */
function create(): Pool {
  const pool = mysql.createPool({
    host: process.env.DB_HOST ?? '127.0.0.1', port: Number(process.env.DB_PORT ?? 3306), user: process.env.DB_USER ?? 'root', password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'teachai_portal', waitForConnections: true, connectionLimit: Number(process.env.DB_POOL ?? 8) || 8, charset: 'utf8mb4', timezone: 'Z', supportBigNumbers: true, bigNumberStrings: false, multipleStatements: false,
    typeCast(field, next) {
      if (field.type === 'DATETIME' || field.type === 'TIMESTAMP') { const s = field.string(); return s ? s.replace(' ', 'T') + 'Z' : null; }
      if (field.type === 'TINY' && field.length === 1) { const s = field.string(); return s === null ? null : s !== '0'; }
      return next();
    },
  });
  (pool as any).pool.on('connection', (c: any) => c.query("SET time_zone = '+00:00'"));   // XAMPP default is local time; we want UTC
  return pool;
}
export const pool: Pool = (globalThis.__tai_pool ??= create());
export const uuid = () => randomUUID();

type Q = Pick<Pool | PoolConnection, 'query'>;
const mk = (c: Q) => ({
  rows: async <T = any>(sql: string, params: unknown[] = []) => (await c.query(sql, params))[0] as T[],
  one: async <T = any>(sql: string, params: unknown[] = []) => ((await c.query(sql, params))[0] as T[])[0] as T | undefined,
  exec: async (sql: string, params: unknown[] = []) => (await c.query(sql, params))[0] as ResultSetHeader,
});
export const { rows, one, exec } = mk(pool);

/** Runs fn in a transaction (commit on success, rollback on throw). */
export async function tx<T>(fn: (q: ReturnType<typeof mk>) => Promise<T>): Promise<T> {
  const conn = await pool.getConnection();
  try { await conn.beginTransaction(); const out = await fn(mk(conn)); await conn.commit(); return out; }
  catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}
export const isDup = (e: any) => e?.code === 'ER_DUP_ENTRY';
/** JSON columns come back as text on MariaDB and as objects on MySQL 8. */
export const json = <T,>(v: unknown, fallback: T): T => { if (v == null) return fallback; if (typeof v === 'string') { try { return JSON.parse(v) as T; } catch { return fallback; } } return v as T; };
