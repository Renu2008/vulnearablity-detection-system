CREATE DATABASE IF NOT EXISTS securescan_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE securescan_db;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS scans (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  target_url VARCHAR(2048) NOT NULL,
  scan_type ENUM('passive') NOT NULL DEFAULT 'passive',
  scan_mode ENUM('demo', 'zap-passive') NOT NULL,
  authorization_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  scan_status ENUM('queued', 'scanning', 'completed', 'failed') NOT NULL DEFAULT 'queued',
  total_vulnerabilities INT UNSIGNED NOT NULL DEFAULT 0,
  critical_count INT UNSIGNED NOT NULL DEFAULT 0,
  high_count INT UNSIGNED NOT NULL DEFAULT 0,
  medium_count INT UNSIGNED NOT NULL DEFAULT 0,
  low_count INT UNSIGNED NOT NULL DEFAULT 0,
  informational_count INT UNSIGNED NOT NULL DEFAULT 0,
  security_score TINYINT UNSIGNED NOT NULL DEFAULT 100,
  started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  KEY ix_scans_user_started (user_id, started_at),
  CONSTRAINT fk_scans_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS vulnerabilities (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  scan_id BIGINT UNSIGNED NOT NULL,
  vulnerability_name VARCHAR(255) NOT NULL,
  severity ENUM('Critical', 'High', 'Medium', 'Low', 'Informational') NOT NULL,
  affected_url VARCHAR(2048) NOT NULL,
  description TEXT NOT NULL,
  potential_impact TEXT NOT NULL,
  recommended_fix TEXT NOT NULL,
  detection_status VARCHAR(80) NOT NULL DEFAULT 'Detected',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_vulnerabilities_scan_severity (scan_id, severity),
  CONSTRAINT fk_vulnerabilities_scan
    FOREIGN KEY (scan_id) REFERENCES scans (id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- Safe, additive migrations for existing SecureScan installations.
-- Existing scan rows are preserved; legacy rows default to demo and unconfirmed.
SET @securescan_schema = DATABASE();

SET @has_scan_mode = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @securescan_schema AND TABLE_NAME = 'scans' AND COLUMN_NAME = 'scan_mode'
);
SET @sql_scan_mode = IF(
  @has_scan_mode = 0,
  "ALTER TABLE scans ADD COLUMN scan_mode ENUM('demo', 'zap-passive') NOT NULL DEFAULT 'demo' AFTER scan_type",
  'SELECT 1'
);
PREPARE securescan_stmt FROM @sql_scan_mode;
EXECUTE securescan_stmt;
DEALLOCATE PREPARE securescan_stmt;

SET @has_authorization_confirmed = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @securescan_schema AND TABLE_NAME = 'scans' AND COLUMN_NAME = 'authorization_confirmed'
);
SET @sql_authorization_confirmed = IF(
  @has_authorization_confirmed = 0,
  'ALTER TABLE scans ADD COLUMN authorization_confirmed BOOLEAN NOT NULL DEFAULT FALSE AFTER scan_mode',
  'SELECT 1'
);
PREPARE securescan_stmt FROM @sql_authorization_confirmed;
EXECUTE securescan_stmt;
DEALLOCATE PREPARE securescan_stmt;

SET @has_informational_count = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @securescan_schema AND TABLE_NAME = 'scans' AND COLUMN_NAME = 'informational_count'
);
SET @sql_informational_count = IF(
  @has_informational_count = 0,
  'ALTER TABLE scans ADD COLUMN informational_count INT UNSIGNED NOT NULL DEFAULT 0 AFTER low_count',
  'SELECT 1'
);
PREPARE securescan_stmt FROM @sql_informational_count;
EXECUTE securescan_stmt;
DEALLOCATE PREPARE securescan_stmt;
