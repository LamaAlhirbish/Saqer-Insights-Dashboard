-- Saqer AI – MySQL Schema + Seed Data
-- Run once: mysql -u root -p < schema.sql

CREATE DATABASE IF NOT EXISTS saqer_ai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE saqer_ai;

CREATE TABLE IF NOT EXISTS sections (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY sections_name_unique (name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS teams (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  section_id INT NOT NULL,
  mailbox_email VARCHAR(255),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY teams_name_unique (name),
  FOREIGN KEY (section_id) REFERENCES sections(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS priorities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  color VARCHAR(7) NOT NULL DEFAULT '#8e9aa0',
  level INT NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS email_statuses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sla_levels (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  color VARCHAR(7) NOT NULL DEFAULT '#8e9aa0',
  max_response_hours DECIMAL(5,2) NOT NULL DEFAULT 8.00,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS escalation_levels (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  level INT NOT NULL DEFAULT 1,
  color VARCHAR(7) DEFAULT '#8e9aa0',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash TEXT NOT NULL,
  full_name VARCHAR(200),
  role VARCHAR(50) NOT NULL DEFAULT 'user',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_admin BOOLEAN NOT NULL DEFAULT FALSE,
  can_manage_users BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY users_email_idx (email),
  UNIQUE KEY users_username_idx (username)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_team_access (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  team_id INT NOT NULL,
  section_id INT NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'member',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY user_team_unique (user_id, team_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
  FOREIGN KEY (section_id) REFERENCES sections(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS email_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ref_code VARCHAR(50) NOT NULL,
  subject TEXT NOT NULL,
  ai_summary TEXT,
  category_id INT,
  type VARCHAR(50),
  priority_id INT,
  owner VARCHAR(200),
  team_id INT,
  status_id INT,
  sla_level_id INT,
  escalation_level_id INT,
  delay_hours DECIMAL(10,2) NOT NULL DEFAULT 0,
  root_cause VARCHAR(200),
  mailbox VARCHAR(255),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_action_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  sla_notified_at DATETIME,
  UNIQUE KEY email_records_ref_unique (ref_code),
  KEY email_records_created_idx (created_at),
  KEY email_records_team_idx (team_id),
  KEY email_records_status_idx (status_id),
  KEY email_records_priority_idx (priority_id),
  KEY email_records_category_idx (category_id),
  KEY email_records_sla_idx (sla_level_id),
  FOREIGN KEY (category_id) REFERENCES categories(id),
  FOREIGN KEY (priority_id) REFERENCES priorities(id),
  FOREIGN KEY (status_id) REFERENCES email_statuses(id),
  FOREIGN KEY (sla_level_id) REFERENCES sla_levels(id),
  FOREIGN KEY (escalation_level_id) REFERENCES escalation_levels(id),
  FOREIGN KEY (team_id) REFERENCES teams(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS email_journey_steps (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email_record_id INT NOT NULL,
  step_order INT NOT NULL,
  action TEXT NOT NULL,
  performed_by VARCHAR(200),
  notes TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY email_journey_email_idx (email_record_id),
  FOREIGN KEY (email_record_id) REFERENCES email_records(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  used BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ───────────────────────── Seed Data ─────────────────────────

INSERT IGNORE INTO sections (id, name) VALUES (1, 'CUSO');

INSERT IGNORE INTO teams (id, name, section_id, mailbox_email) VALUES
  (1, 'APIM',     1, 'apim@cuso.ai'),
  (2, 'ePayment', 1, 'epayment@cuso.ai'),
  (3, 'CRM',      1, 'crm@cuso.ai');

INSERT IGNORE INTO categories (id, name) VALUES
  (1,  'CRM Issue'),
  (2,  'Payment Issue'),
  (3,  'Order Failure'),
  (4,  'Complaint'),
  (5,  'Follow-up'),
  (6,  'Request'),
  (7,  'API Issue'),
  (8,  'Integration Failure'),
  (9,  'Security Alert'),
  (10, 'Performance Issue');

INSERT IGNORE INTO priorities (id, name, color, level) VALUES
  (1, 'Critical', '#ff375e', 1),
  (2, 'High',     '#ff6a39', 2),
  (3, 'Medium',   '#ffdd40', 3),
  (4, 'Low',      '#00c48c', 4);

INSERT IGNORE INTO email_statuses (id, name) VALUES
  (1, 'Open'),
  (2, 'In Progress'),
  (3, 'Delayed'),
  (4, 'Resolved'),
  (5, 'Escalated');

INSERT IGNORE INTO sla_levels (id, name, color, max_response_hours) VALUES
  (1, 'On Track', '#00c48c', 8.00),
  (2, 'Warning',  '#ffdd40', 4.00),
  (3, 'At Risk',  '#ff6a39', 2.00),
  (4, 'Breached', '#ff375e', 0.00);

INSERT IGNORE INTO escalation_levels (id, name, level, color) VALUES
  (1, 'Normal',          1, '#8e9aa0'),
  (2, 'Section Manager', 2, '#ffdd40'),
  (3, 'Director',        3, '#ff6a39'),
  (4, 'GM',              4, '#ff375e'),
  (5, 'VP',              5, '#a54ee1');

-- Default admin users  (password = "123456" for lama, "Password123" for ahmed)
-- bcrypt hashes – regenerate with: python3 -c "import bcrypt; print(bcrypt.hashpw(b'123456', bcrypt.gensalt()).decode())"
INSERT IGNORE INTO users (id, username, email, password_hash, full_name, role, is_admin, can_manage_users) VALUES
  (1, 'lama',  'lama@aa.aa',    '$2b$12$placeholder_replace_me', 'Lama Admin', 'user', TRUE, TRUE),
  (2, 'ahmed', 'ahmed@cuso.ai', '$2b$12$placeholder_replace_me', 'Ahmed Admin', 'user', TRUE, TRUE);

-- NOTE: Run the seed_passwords.py helper to set real bcrypt hashes before first login.
