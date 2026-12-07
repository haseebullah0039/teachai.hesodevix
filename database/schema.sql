-- TeachAI x HisoDevixStudio — Student Seminar & Hosting Portal
-- MySQL / MariaDB schema (XAMPP: MariaDB 10.4+). Import via phpMyAdmin (Import tab) or:
--   C:\xampp\mysql\bin\mysql.exe -u root < database\schema.sql
-- All timestamps are stored in UTC (the app sets the session time zone to +00:00).
-- There is no direct browser access to the database: only the Next.js server connects, with a limited-privilege user.

CREATE DATABASE IF NOT EXISTS teachai_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE teachai_portal;
SET NAMES utf8mb4;

-- ================= AUTH =================
CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) NOT NULL PRIMARY KEY,
  email VARCHAR(254) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,                 -- scrypt$N$salt$hash (never plain text)
  email_verified_at DATETIME(3) NULL,
  is_blocked TINYINT(1) NOT NULL DEFAULT 0,            -- suspended/deactivated accounts cannot sign in
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY users_email_uq (email)                    -- case-insensitive (utf8mb4_unicode_ci)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sessions (
  id CHAR(64) NOT NULL PRIMARY KEY,                    -- SHA-256 of the cookie token (token itself is never stored)
  user_id CHAR(36) NOT NULL,
  expires_at DATETIME(3) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY sessions_user_idx (user_id), KEY sessions_exp_idx (expires_at),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS auth_tokens (               -- email verification + password reset links (single use, hashed)
  id CHAR(64) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  type VARCHAR(10) NOT NULL,
  expires_at DATETIME(3) NOT NULL,
  used_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT chk_token_type CHECK (type IN ('verify','reset')),
  KEY tokens_user_idx (user_id),
  CONSTRAINT fk_tokens_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS admin_users (
  user_id CHAR(36) NOT NULL PRIMARY KEY,
  email VARCHAR(254) NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'admin',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT fk_admin_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS rate_limits (
  k VARCHAR(160) NOT NULL,
  window_start BIGINT NOT NULL,
  hits INT NOT NULL DEFAULT 1,
  PRIMARY KEY (k, window_start)
) ENGINE=InnoDB;

-- ================= CONFIG =================
CREATE TABLE IF NOT EXISTS institutes (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY institutes_name_uq (name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS campaign_settings (
  id INT NOT NULL PRIMARY KEY,
  provider_name VARCHAR(100) NOT NULL DEFAULT 'Hosting.com',
  plan_name VARCHAR(100) NOT NULL DEFAULT 'Starter Plan',
  referral_url TEXT NULL,
  coupon_code VARCHAR(100) NULL,                       -- stored exactly as typed (spaces/case preserved)
  refund_amount_pkr INT NOT NULL DEFAULT 4651,
  refund_target_text TEXT NOT NULL,
  default_validity_hours INT NOT NULL DEFAULT 48,
  registration_open TINYINT(1) NOT NULL DEFAULT 1,
  login_enabled TINYINT(1) NOT NULL DEFAULT 1,
  referral_visible TINYINT(1) NOT NULL DEFAULT 1,
  coupon_visible TINYINT(1) NOT NULL DEFAULT 1,
  submissions_open TINYINT(1) NOT NULL DEFAULT 1,
  campaign_expires_at DATETIME(3) NULL,
  guest_chat_enabled TINYINT(1) NOT NULL DEFAULT 0,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT chk_campaign_one CHECK (id = 1),
  CONSTRAINT chk_refund_nonneg CHECK (refund_amount_pkr >= 0),
  CONSTRAINT chk_validity_pos CHECK (default_validity_hours > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS seminar_settings (
  id INT NOT NULL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  hero_heading VARCHAR(255) NOT NULL,
  hero_subtitle TEXT NOT NULL,
  seminar_start DATETIME(3) NULL,                      -- NULL => "date to be announced", countdown hidden
  seminar_timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Karachi',
  venue VARCHAR(255) NULL,
  online_details VARCHAR(500) NULL,
  registration_open TINYINT(1) NOT NULL DEFAULT 1,
  registration_note VARCHAR(500) NULL,
  fee_info VARCHAR(500) NULL,                          -- NULL => not stated (we never assume "free")
  about TEXT NOT NULL,
  topics JSON NOT NULL, faqs JSON NOT NULL, organizers JSON NOT NULL, contact JSON NOT NULL,
  campaign_code VARCHAR(80) NOT NULL DEFAULT 'seminar-2026',
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT chk_seminar_one CHECK (id = 1)
) ENGINE=InnoDB;

-- ================= STUDENT ACCOUNTS =================
CREATE TABLE IF NOT EXISTS profiles (
  id CHAR(36) NOT NULL PRIMARY KEY,                    -- = users.id
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL,
  whatsapp VARCHAR(20) NOT NULL,
  institute_id CHAR(36) NOT NULL,
  account_status VARCHAR(12) NOT NULL DEFAULT 'active',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY profiles_email_uq (email),
  CONSTRAINT chk_profile_status CHECK (account_status IN ('active','suspended','deactivated')),
  CONSTRAINT fk_profile_user FOREIGN KEY (id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_profile_inst FOREIGN KEY (institute_id) REFERENCES institutes(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS student_accounts (
  user_id CHAR(36) NOT NULL PRIMARY KEY,
  student_code VARCHAR(20) NOT NULL,                   -- e.g. STU-7K3QF9XH
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY student_code_uq (student_code),
  CONSTRAINT fk_sa_profile FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS hosting_offers (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'inactive',
  activated_at DATETIME(3) NULL,
  expires_at DATETIME(3) NULL,
  validity_hours INT NULL,                             -- per-student override; NULL = global default
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY offer_user_uq (user_id),
  CONSTRAINT chk_offer_status CHECK (status IN ('inactive','active','disabled')),
  CONSTRAINT chk_offer_hours CHECK (validity_hours IS NULL OR validity_hours > 0),
  CONSTRAINT fk_offer_profile FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS referral_events (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  event_type VARCHAR(8) NOT NULL,
  url TEXT NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT chk_ref_type CHECK (event_type IN ('copy','open')),
  KEY ref_user_idx (user_id),
  CONSTRAINT fk_ref_profile FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS coupon_events (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  coupon_code VARCHAR(100) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY coupon_user_idx (user_id),
  CONSTRAINT fk_coupon_profile FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ================= SUBMISSIONS / REFUNDS =================
CREATE TABLE IF NOT EXISTS purchase_submissions (
  id CHAR(36) NOT NULL PRIMARY KEY,
  submission_code VARCHAR(20) NOT NULL,                -- e.g. SUB-9XK2M4QA
  user_id CHAR(36) NOT NULL,
  note VARCHAR(1000) NULL,
  confirmed TINYINT(1) NOT NULL,
  verification_status VARCHAR(30) NOT NULL DEFAULT 'pending',
  verified_via VARCHAR(40) NULL,
  student_feedback TEXT NULL,                          -- visible to the student
  admin_notes TEXT NULL,                               -- INTERNAL, never sent to students
  superseded TINYINT(1) NOT NULL DEFAULT 0,
  submitted_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  reviewed_by CHAR(36) NULL,
  reviewed_at DATETIME(3) NULL,
  -- One LIVE submission per student: NULL when superseded, so only live rows collide.
  live_key CHAR(36) GENERATED ALWAYS AS (IF(superseded = 0, user_id, NULL)) STORED,
  UNIQUE KEY submission_code_uq (submission_code),
  UNIQUE KEY one_live_submission (live_key),
  KEY sub_user_idx (user_id), KEY sub_status_idx (verification_status),
  CONSTRAINT chk_confirmed CHECK (confirmed = 1),
  CONSTRAINT chk_ver_status CHECK (verification_status IN ('pending','under_review','verified','rejected','additional_info_required')),
  CONSTRAINT chk_verified_source CHECK (verification_status <> 'verified' OR verified_via IS NOT NULL),
  CONSTRAINT fk_sub_profile FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS submission_attachments (
  id CHAR(36) NOT NULL PRIMARY KEY,
  submission_id CHAR(36) NOT NULL,
  kind VARCHAR(12) NOT NULL,
  storage_path VARCHAR(400) NOT NULL,                  -- relative path under PRIVATE storage dir (never web-served)
  original_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(60) NOT NULL,
  size_bytes BIGINT NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY att_uq (submission_id, kind),
  CONSTRAINT chk_att_kind CHECK (kind IN ('invoice','screenshot')),
  CONSTRAINT chk_att_size CHECK (size_bytes BETWEEN 1 AND 10485760),
  CONSTRAINT fk_att_sub FOREIGN KEY (submission_id) REFERENCES purchase_submissions(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS refund_requests (
  id CHAR(36) NOT NULL PRIMARY KEY,
  submission_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  amount_pkr INT NOT NULL,                             -- snapshot of the campaign amount at submission time
  target_text TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'submitted',
  student_feedback TEXT NULL,
  admin_notes TEXT NULL,
  transaction_ref VARCHAR(120) NULL,
  completed_at DATETIME(3) NULL,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY refund_sub_uq (submission_id),
  CONSTRAINT chk_refund_status CHECK (status IN ('submitted','under_review','approved','processing','refunded','rejected','additional_info_required')),
  CONSTRAINT chk_refund_done CHECK (status <> 'refunded' OR (transaction_ref IS NOT NULL AND completed_at IS NOT NULL)),
  CONSTRAINT fk_refund_sub FOREIGN KEY (submission_id) REFERENCES purchase_submissions(id) ON DELETE CASCADE,
  CONSTRAINT fk_refund_profile FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ================= NOTIFICATIONS / CHAT / AUDIT =================
CREATE TABLE IF NOT EXISTS notifications (
  id CHAR(36) NOT NULL PRIMARY KEY,
  audience VARCHAR(8) NOT NULL,
  user_id CHAR(36) NULL,                               -- NULL for admin audience
  title VARCHAR(200) NOT NULL,
  body VARCHAR(500) NULL,
  link VARCHAR(300) NULL,
  dedupe_key VARCHAR(200) NULL,
  read_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY notif_dedupe_uq (dedupe_key),
  KEY notif_user_idx (user_id, created_at),
  CONSTRAINT chk_notif_aud CHECK ((audience = 'student' AND user_id IS NOT NULL) OR (audience = 'admin' AND user_id IS NULL)),
  CONSTRAINT fk_notif_profile FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS live_chat_conversations (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NULL,                               -- one conversation per student
  guest_token CHAR(48) NULL,
  guest_name VARCHAR(80) NULL,
  guest_email VARCHAR(254) NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'open',
  assigned_to CHAR(36) NULL,
  last_message_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  last_message_preview VARCHAR(200) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY chat_user_uq (user_id), UNIQUE KEY chat_guest_uq (guest_token),
  CONSTRAINT chk_chat_status CHECK (status IN ('open','closed','resolved')),
  CONSTRAINT chk_chat_owner CHECK (user_id IS NOT NULL OR guest_token IS NOT NULL),
  CONSTRAINT fk_chat_profile FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_chat_assignee FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS live_chat_messages (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  conversation_id CHAR(36) NOT NULL,
  sender_role VARCHAR(8) NOT NULL,
  sender_id CHAR(36) NULL,
  body TEXT NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY msgs_conv_idx (conversation_id, id),
  CONSTRAINT chk_msg_role CHECK (sender_role IN ('student','guest','admin')),
  CONSTRAINT chk_msg_len CHECK (CHAR_LENGTH(body) BETWEEN 1 AND 2000),
  CONSTRAINT fk_msg_conv FOREIGN KEY (conversation_id) REFERENCES live_chat_conversations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS admin_activity_logs (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  admin_id CHAR(36) NULL,
  admin_email VARCHAR(254) NULL,
  action VARCHAR(80) NOT NULL,
  target_type VARCHAR(40) NULL,
  target_id VARCHAR(80) NULL,
  details JSON NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB;

-- ================= LEGACY SEMINAR ENROLLMENT (public seminar registration form) =================
CREATE TABLE IF NOT EXISTS students (
  id CHAR(36) NOT NULL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL,
  whatsapp VARCHAR(20) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY students_email_uq (email), UNIQUE KEY students_wa_uq (whatsapp)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS registrations (
  id CHAR(36) NOT NULL PRIMARY KEY,
  reg_code VARCHAR(20) NOT NULL,
  student_id CHAR(36) NOT NULL,
  hosting_email VARCHAR(254) NOT NULL,
  confirmed_same_email TINYINT(1) NOT NULL,
  privacy_consent TINYINT(1) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY reg_code_uq (reg_code), UNIQUE KEY reg_student_uq (student_id), UNIQUE KEY reg_hosting_uq (hosting_email),
  CONSTRAINT chk_reg_consent CHECK (confirmed_same_email = 1 AND privacy_consent = 1),
  CONSTRAINT fk_reg_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ================= SEED DATA (no invented business data) =================
INSERT IGNORE INTO institutes (id, name, sort_order) VALUES
  ('11111111-1111-4111-8111-111111111111', 'Chakdara Polytechnic Institute (CPI Chakdara)', 1),
  ('22222222-2222-4222-8222-222222222222', 'Thana Institute of Technology (TIT)', 2);

INSERT IGNORE INTO campaign_settings (id, referral_url, coupon_code, refund_target_text) VALUES (1,
  'https://hosting.com?utm_source=fp_influencer&utm_medium=16004190&utm_campaign=45803&utm_content=influencers&fpr=lupl6b',
  'TEJ AI', 'Within 2 working hours after a complete and valid submission has been received and verified.');

INSERT IGNORE INTO seminar_settings (id, title, hero_heading, hero_subtitle, about, topics, faqs, organizers, contact) VALUES (1,
 'Student Seminar: AI, Digital Skills & Web Hosting',
 'Explore the Future of AI & Digital Infrastructure',
 'Learn modern AI skills, explore professional web hosting, and take your first step towards building your digital future with TeachAI × HisoDevixStudio.',
 'This seminar introduces students to Artificial Intelligence, practical digital skills, and the fundamentals of getting online with a domain and web hosting. Full details are managed by the organizers.',
 '[{"title":"Introduction to Artificial Intelligence","description":"What AI is, how it works, and where it is used."},{"title":"Practical AI Tools","description":"Hands-on overview of AI tools for study and work."},{"title":"AI-Powered Productivity","description":"Work faster and smarter with AI assistants."},{"title":"Modern Digital Skills","description":"Skills that matter in today''s digital economy."},{"title":"Website Development","description":"How websites are built and launched."},{"title":"Domains & Web Hosting","description":"Registering a domain and choosing hosting."},{"title":"Building an Online Presence","description":"Portfolio, brand and visibility online."},{"title":"Digital Entrepreneurship & Freelancing","description":"Opportunities to earn with digital skills."}]',
 '[{"q":"Who can participate in this seminar?","a":"Students interested in AI and digital skills. The organizers will confirm any eligibility details on this page."},{"q":"How can I register?","a":"Create a student account, verify your email, and sign in to your dashboard."},{"q":"Is the seminar free?","a":"Fee information, if any, is confirmed by the organizers and shown in the seminar details section."},{"q":"What will I learn?","a":"See the “What You Will Learn” section for the seminar topics."},{"q":"Do I need previous AI knowledge?","a":"The organizers will confirm prerequisites. Please check the seminar details."},{"q":"How do I purchase hosting?","a":"Sign in, open your dashboard, copy the referral link and coupon code, and follow the purchase instructions."},{"q":"Why must I use the same email address?","a":"Your purchase is matched to your account using the email you registered with."},{"q":"Where can I find my coupon code?","a":"In your student dashboard under Hosting Referral & Coupon."},{"q":"How can I verify my hosting purchase?","a":"Upload your invoice and order screenshot in the dashboard. Organizers review each submission before marking it verified."},{"q":"How will I receive seminar updates?","a":"Updates will be sent via the WhatsApp number and email you registered."}]',
 '{"teachai":{"website":"https://teachai.pk","description":"TeachAI — Making AI Work for Everyone. AI education, capacity building and digital inclusion: AI training and workshops, curriculum development, training of trainers, AI readiness assessments and AI adoption support.","logo_url":""},"hisodevix":{"website":"https://hisodevixstudio.com","description":"HisoDevixStudio is the website owner and technology partner hosting this seminar portal.","logo_url":""}}',
 '{"email_teachai":"hello@teachai.pk","whatsapp":"","email_hisodevix":"","social":[]}');
