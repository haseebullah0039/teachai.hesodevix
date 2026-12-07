-- Upgrade an EXISTING database (imported from an older schema.sql) to the current version. Safe to run more than once.
-- Needs MariaDB 10.0+ (Hostinger / XAMPP). On MySQL 8 remove the "IF NOT EXISTS" parts and skip columns that already exist.
-- Run it in phpMyAdmin > SQL tab, with your database selected.

-- Account creation now asks for the email the student will use to buy hosting
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS hosting_email VARCHAR(254) NULL AFTER whatsapp;
UPDATE profiles SET hosting_email = email WHERE hosting_email IS NULL;

-- Refund payout details (Easypaisa / JazzCash / bank)
ALTER TABLE refund_requests ADD COLUMN IF NOT EXISTS payout_method VARCHAR(20) NULL AFTER target_text;
ALTER TABLE refund_requests ADD COLUMN IF NOT EXISTS payout_account_name VARCHAR(120) NULL AFTER payout_method;
ALTER TABLE refund_requests ADD COLUMN IF NOT EXISTS payout_account_number VARCHAR(40) NULL AFTER payout_account_name;
ALTER TABLE refund_requests ADD COLUMN IF NOT EXISTS payout_bank_name VARCHAR(80) NULL AFTER payout_account_number;

-- Old seminar-enrollment tables are no longer used
DROP TABLE IF EXISTS registrations;
DROP TABLE IF EXISTS students;

-- Current coupon code
UPDATE campaign_settings SET coupon_code = 'TEACHAI' WHERE coupon_code IN ('TEJ AI', 'TEACHAI ') ;

ALTER TABLE refund_requests ADD CONSTRAINT IF NOT EXISTS chk_payout_method CHECK (payout_method IS NULL OR payout_method IN ('easypaisa','jazzcash','bank'));
