// Usage: node --env-file=.env.local scripts/create-admin.mjs <email> <password>
// Creates (or resets) an administrator in MySQL: users row (email pre-verified, scrypt-hashed password) + admin_users row.
import mysql from 'mysql2/promise';
import { randomBytes, randomUUID, scryptSync } from 'node:crypto';

const [email, password] = process.argv.slice(2);
if (!email || !password || password.length < 10) {
  console.error('Usage: create-admin.mjs <email> <password (10+ chars)>');
  process.exit(1);
}
const salt = randomBytes(16);
const key = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
const hash = `scrypt$16384$${salt.toString('base64')}$${key.toString('base64')}`; // same format as src/lib/auth.ts

const db = await mysql.createConnection({
  host: process.env.DB_HOST ?? '127.0.0.1',
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER ?? 'root',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME ?? 'teachai_portal',
});
await db.query("SET time_zone = '+00:00'");
const lower = email.trim().toLowerCase();
const [existingRows] = await db.query('SELECT id FROM users WHERE email = ?', [lower]);
const existing = existingRows[0];
const id = existing?.id ?? randomUUID();
if (existing) {
  await db.query('UPDATE users SET password_hash = ?, email_verified_at = COALESCE(email_verified_at, UTC_TIMESTAMP(3)), is_blocked = 0 WHERE id = ?', [hash, id]);
} else {
  await db.query('INSERT INTO users (id, email, password_hash, email_verified_at) VALUES (?,?,?,UTC_TIMESTAMP(3))', [id, lower, hash]);
}
await db.query('INSERT INTO admin_users (user_id, email) VALUES (?,?) ON DUPLICATE KEY UPDATE email = VALUES(email)', [id, lower]);
await db.query('DELETE FROM sessions WHERE user_id = ?', [id]);
console.log(`Admin ready: ${lower}`);
await db.end();
