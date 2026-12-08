import 'server-only';
import { pool } from './db';

/** Additive, idempotent schema upgrades (never drops or rewrites data). Lets a database imported from an older schema.sql
 *  catch up automatically. Works on MariaDB and MySQL 8 (checks information_schema instead of "ADD COLUMN IF NOT EXISTS"). */
const COLUMNS: { table: string; column: string; ddl: string; after?: string; backfill?: string }[] = [
  { table: 'profiles', column: 'hosting_email', ddl: 'VARCHAR(254) NULL', after: 'whatsapp', backfill: 'UPDATE profiles SET hosting_email = email WHERE hosting_email IS NULL' },
  { table: 'refund_requests', column: 'payout_method', ddl: 'VARCHAR(20) NULL', after: 'target_text' },
  { table: 'refund_requests', column: 'payout_account_name', ddl: 'VARCHAR(120) NULL', after: 'payout_method' },
  { table: 'refund_requests', column: 'payout_account_number', ddl: 'VARCHAR(40) NULL', after: 'payout_account_name' },
  { table: 'refund_requests', column: 'payout_bank_name', ddl: 'VARCHAR(80) NULL', after: 'payout_account_number' },
];

let running: Promise<string[]> | null = null;
/** Returns the list of changes made. Concurrent callers share one run. */
export function migrate(): Promise<string[]> {
  running ??= (async () => {
    const done: string[] = [];
    try {
      const [tables] = await pool.query('SELECT table_name AS t FROM information_schema.tables WHERE table_schema = DATABASE()') as any;
      const have = new Set((tables as { t: string }[]).map((r) => String(r.t).toLowerCase()));
      for (const c of COLUMNS) {
        if (!have.has(c.table)) continue;                                   // table missing entirely → needs a full schema.sql import
        const [r] = await pool.query('SELECT COUNT(*) AS n FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?', [c.table, c.column]) as any;
        if (Number(r[0].n) > 0) continue;
        await pool.query(`ALTER TABLE \`${c.table}\` ADD COLUMN \`${c.column}\` ${c.ddl}${c.after ? ` AFTER \`${c.after}\`` : ''}`);
        if (c.backfill) await pool.query(c.backfill);
        done.push(`${c.table}.${c.column}`);
      }
      // Fill-if-empty defaults (never overwrites anything an admin has set)
      const [ss] = await pool.query('SELECT seminar_start, venue, contact FROM seminar_settings WHERE id = 1') as any;
      const row = (ss as any[])[0];
      if (row) {
        const sets: string[] = [];
        if (!row.seminar_start) sets.push("seminar_start = '2026-12-08 09:00:00.000'", "seminar_timezone = 'Asia/Karachi'");
        if (!row.venue || !String(row.venue).trim()) sets.push("venue = 'CPI Chakdara (Chakdara Polytechnic Institute)'");
        if (sets.length) { await pool.query(`UPDATE seminar_settings SET ${sets.join(', ')} WHERE id = 1`); done.push('seminar date/venue defaults'); }
        let contact: Record<string, unknown> = {}; try { contact = typeof row.contact === 'string' ? JSON.parse(row.contact) : (row.contact ?? {}); } catch { /* keep {} */ }
        let changed = false;
        if (!contact.whatsapp) { contact.whatsapp = '+923420401494'; changed = true; }
        if (!contact.email_hisodevix) { contact.email_hisodevix = 'contact@hesodevixstudio.com'; changed = true; }
        if (changed) { await pool.query('UPDATE seminar_settings SET contact = ? WHERE id = 1', [JSON.stringify(contact)]); done.push('contact defaults'); }
      }
      if (done.length) console.log('[migrate] changes:', done.join(', '));
    } catch (e: any) { console.error('[migrate] failed:', e?.code, e?.sqlMessage ?? e?.message); }
    return done;
  })().finally(() => { setTimeout(() => { running = null; }, 30_000); });   // allow a re-check later, but not on every request
  return running;
}
