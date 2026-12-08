# TeachAI × HesoDevixStudio — Student Seminar, Hosting Offer & Refund Portal

Next.js 15 (App Router) · TypeScript · Tailwind · **MySQL/MariaDB (XAMPP)**. Target: `https://techai.hesodevixstudio.com`

## 1. Local setup (XAMPP)
1. In the XAMPP Control Panel start **MySQL** (Apache is not needed).
2. Import the schema (creates DB `teachai_portal`, 20 tables, seeds institutes + campaign):
   `C:\xampp\mysql\bin\mysql.exe --default-character-set=utf8mb4 -u root < database\schema.sql`
   (keep the `utf8mb4` flag: without it curly quotes and dashes in the seed text become `?`)
   (or phpMyAdmin → Import → `database/schema.sql`)
3. `copy .env.example .env.local` and check `DB_*` (XAMPP default: user `root`, empty password, port 3306).
4. `npm install`
5. Create the administrator: `npm run create-admin -- you@example.com "StrongPassword!"`
6. `npx next dev -p 3003` → http://localhost:3003 · admin at `/admin/login`.

## 2. What it does
Account creation replaces seminar enrollment: students sign up with name, WhatsApp (no +92 needed), institute, login email and the **email they will use to buy hosting**. Then: (email verification, login/remember-me, forgot/reset) → dashboard → gated Hosting.com referral
link + coupon (copy events tracked) → admin activates a **48 h** submission window (configurable, per student or global; extend / set
expiry / disable / re-enable) → invoice PDF + order screenshot upload (≤10 MB, real file-signature checks, private storage) → admin
verification (needs an official source) → refund tracking (PKR 4,651) → live chat (SSE) + in-app notifications → audit log.

## 3. Admin
`/admin` — accounts, institutes, submissions (view/download/ZIP, verify, refund status), campaign controls (referral URL, coupon,
visibility, refund amount, default window), live chat, website content (**add the HesoDevixStudio email and WhatsApp number here**),
audit log, CSV export.

## 4. Email
Without SMTP the verification/reset link is printed on the server console and shown on screen **in development only**
(`DEV_SHOW_EMAIL_LINKS=1`, never in production). For production set `SMTP_HOST/PORT/USER/PASS`, `MAIL_FROM`, `NEXT_PUBLIC_SITE_URL`.

## 5. Production notes
- Needs a **Node host** (not serverless): long-lived MySQL pool, SSE chat, and files on disk (`STORAGE_DIR` — back it up, keep it outside the web root).
- Use a dedicated MySQL user with a strong password, not `root`. Serve over HTTPS (secure cookies are automatic when `NODE_ENV=production`).
- `npm run build && npx next start -p 3003`
- Rate limiting is stored in the DB (`rate_limits`). Sign-up allows 60 well-formed attempts per hour per network (a whole institute can share one IP) and 6 per email; typos don't count. If the limiter table itself breaks it logs and lets requests through, so it never shows a misleading "too many attempts".
- **Existing database from an older version?** The app now repairs missing columns by itself when it starts (and when sign-up or `/api/health` hits one), so just redeploy and restart. `database/upgrade.sql` does the same by hand in phpMyAdmin (safe to run twice). A database with no tables at all still needs the full `database/schema.sql` import. Check `https://your-site/api/health` — it must return `{"database":true,"schema":true}`.
- No SMTP yet? Students can't receive verification emails. An admin can open Student accounts → the student → **Mark email as verified**.
- **Uploads failing?** Open `/api/health`: `"storage":false` means the app cannot write to `STORAGE_DIR` — set it to a folder your Node user can write (e.g. `/home/<user>/teachai-storage`) and restart. Screenshots over 1.5 MB are shrunk in the browser before upload; if your host/proxy limits request size, keep it at 25 MB or more (invoice PDF + screenshot are up to 10 MB each).
- Shared hosting with a low MySQL connection limit: set `DB_POOL` (default 8) lower, e.g. 4.

## 6. Honest limitations
Refunds are **recorded and tracked**, not paid by this software. "Verified" is set by an admin from an official source
(affiliate dashboard / provider API); a screenshot alone is never treated as proof. Notifications are in-app only (email is used only for verify/reset).
