-- =====================================================================
-- Our Government Our Responsibility (మన ప్రభుత్వం - మన బాధ్యత)
-- Andhra Pradesh Voice-First Civic Grievance & Transparency Portal
-- Powered by HackPulse Core (VIIT)
-- Complete MySQL 8.0+ Relational Database Schema & Seed Data
-- =====================================================================

CREATE DATABASE IF NOT EXISTS `our_govt_our_responsibility`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `our_govt_our_responsibility`;

-- 1. USERS (Citizens, Ministers, Sachivalayam Members)
CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(40) NOT NULL PRIMARY KEY,
  `login_id` VARCHAR(64) NOT NULL UNIQUE,
  `aadhaar_number` CHAR(12) NOT NULL UNIQUE,
  `full_name` VARCHAR(140) NOT NULL,
  `full_name_te` VARCHAR(140) NULL,
  `role` ENUM('citizen', 'minister', 'sachivalayam') NOT NULL DEFAULT 'citizen',
  `official_title` VARCHAR(180) NULL,
  `dob` DATE NOT NULL,
  `age` TINYINT UNSIGNED NOT NULL,
  `phone` VARCHAR(15) NULL,
  `district` VARCHAR(80) NOT NULL,
  `ward` VARCHAR(140) NOT NULL,
  `assigned_dept` VARCHAR(40) NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `warnings_count` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `blocked_until` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_users_role` (`role`),
  INDEX `idx_users_district` (`district`)
) ENGINE=InnoDB;

-- 2. DEPARTMENTS
CREATE TABLE IF NOT EXISTS `departments` (
  `id` VARCHAR(40) NOT NULL PRIMARY KEY,
  `name_en` VARCHAR(120) NOT NULL,
  `name_te` VARCHAR(120) NOT NULL,
  `minister_id` VARCHAR(40) NULL,
  `email` VARCHAR(120) NOT NULL,
  FOREIGN KEY (`minister_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 3. COMPLAINTS / FORMAL PETITIONS
CREATE TABLE IF NOT EXISTS `complaints` (
  `id` VARCHAR(40) NOT NULL PRIMARY KEY,
  `citizen_id` VARCHAR(40) NOT NULL,
  `citizen_name` VARCHAR(140) NOT NULL,
  `aadhaar_masked` VARCHAR(20) NOT NULL,
  `district` VARCHAR(80) NOT NULL,
  `ward` VARCHAR(140) NOT NULL,
  `language` ENUM('en', 'te') NOT NULL DEFAULT 'en',
  `dept_id` VARCHAR(40) NOT NULL,
  `dept_name` VARCHAR(120) NOT NULL,
  `assigned_minister_id` VARCHAR(40) NULL,
  `assigned_sachivalayam_id` VARCHAR(40) NULL,
  `subject` VARCHAR(255) NOT NULL,
  `formal_letter` LONGTEXT NOT NULL,
  `proof_id` VARCHAR(40) NOT NULL,
  `geotag` VARCHAR(80) NULL,
  `geotag_lat` DECIMAL(9,6) NULL,
  `geotag_lng` DECIMAL(9,6) NULL,
  `proof_image_url` LONGTEXT NULL,
  `priority` ENUM('Low', 'Medium', 'High', 'Critical') NOT NULL DEFAULT 'High',
  `status` ENUM('Submitted', 'Under Review', 'In Progress', 'Rectified') NOT NULL DEFAULT 'Submitted',
  `reminder_count` INT UNSIGNED NOT NULL DEFAULT 1,
  `last_reminded_at` DATETIME NULL,
  `resolution_note` TEXT NULL,
  `resolution_proof_url` LONGTEXT NULL,
  `resolved_by` VARCHAR(160) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `resolved_at` DATETIME NULL,
  FOREIGN KEY (`citizen_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`dept_id`) REFERENCES `departments`(`id`),
  FOREIGN KEY (`assigned_minister_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`assigned_sachivalayam_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  INDEX `idx_complaints_status` (`status`),
  INDEX `idx_complaints_minister` (`assigned_minister_id`),
  INDEX `idx_complaints_sachivalayam` (`assigned_sachivalayam_id`)
) ENGINE=InnoDB;

-- 4. NOTIFICATIONS & PERSISTENT REMINDERS
CREATE TABLE IF NOT EXISTS `notifications` (
  `id` VARCHAR(40) NOT NULL PRIMARY KEY,
  `user_id` VARCHAR(40) NOT NULL,
  `complaint_id` VARCHAR(40) NULL,
  `title_en` VARCHAR(200) NOT NULL,
  `title_te` VARCHAR(200) NULL,
  `message_en` TEXT NOT NULL,
  `message_te` TEXT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`complaint_id`) REFERENCES `complaints`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 5. AP FINANCE BUDGET (RTI ACT STRUCTURE)
CREATE TABLE IF NOT EXISTS `budget_departments` (
  `id` VARCHAR(40) NOT NULL PRIMARY KEY,
  `dept_en` VARCHAR(140) NOT NULL,
  `dept_te` VARCHAR(140) NOT NULL,
  `allocated_cr` DECIMAL(12,2) NOT NULL,
  `released_cr` DECIMAL(12,2) NOT NULL,
  `utilized_cr` DECIMAL(12,2) NOT NULL,
  `rti_ref` VARCHAR(60) NOT NULL,
  `fiscal_year` VARCHAR(12) NOT NULL DEFAULT '2026-27'
) ENGINE=InnoDB;

-- 6. PUBLIC WORKS & ROAD EXPENDITURE LEDGER
CREATE TABLE IF NOT EXISTS `work_expenditures` (
  `id` VARCHAR(40) NOT NULL PRIMARY KEY,
  `title_en` VARCHAR(220) NOT NULL,
  `title_te` VARCHAR(220) NULL,
  `department` VARCHAR(120) NOT NULL,
  `district` VARCHAR(80) NOT NULL,
  `sanctioned_cr` DECIMAL(10,2) NOT NULL,
  `spent_cr` DECIMAL(10,2) NOT NULL,
  `progress_pct` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `status` VARCHAR(40) NOT NULL,
  `contractor` VARCHAR(140) NULL,
  `rti_ref` VARCHAR(60) NOT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 7. WELFARE SCHEMES & GRIEVANCE STATUS
CREATE TABLE IF NOT EXISTS `welfare_schemes` (
  `id` VARCHAR(40) NOT NULL PRIMARY KEY,
  `name_en` VARCHAR(160) NOT NULL,
  `name_te` VARCHAR(160) NULL,
  `category` VARCHAR(60) NOT NULL,
  `budget_cr` DECIMAL(12,2) NOT NULL,
  `beneficiaries` VARCHAR(80) NOT NULL,
  `active_grievances` INT UNSIGNED NOT NULL DEFAULT 0,
  `resolved_pct` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `avg_resolution_days` TINYINT UNSIGNED NOT NULL DEFAULT 3,
  `status_en` VARCHAR(120) NOT NULL,
  `status_te` VARCHAR(120) NULL
) ENGINE=InnoDB;

-- 8. ABUSE / SILLY JOKE WARNING LOGS (3 WARNINGS -> 48H BLOCK)
CREATE TABLE IF NOT EXISTS `abuse_logs` (
  `id` VARCHAR(40) NOT NULL PRIMARY KEY,
  `user_id` VARCHAR(40) NOT NULL,
  `user_name` VARCHAR(140) NOT NULL,
  `message_text` TEXT NOT NULL,
  `warning_number` TINYINT UNSIGNED NOT NULL,
  `action_taken` ENUM('WARNING_ISSUED', 'ACCOUNT_BLOCKED_48H') NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. AUDIT LOGS
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` VARCHAR(40) NOT NULL PRIMARY KEY,
  `actor` VARCHAR(80) NOT NULL,
  `action` VARCHAR(80) NOT NULL,
  `details` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =====================================================================
-- TRIGGER: Automatically block account for 48 hours after 3 warnings
-- =====================================================================
DELIMITER //
CREATE TRIGGER `trg_enforce_three_strike_block`
BEFORE UPDATE ON `users`
FOR EACH ROW
BEGIN
  IF NEW.warnings_count > 3 AND (OLD.blocked_until IS NULL OR OLD.blocked_until < NOW()) THEN
    SET NEW.blocked_until = DATE_ADD(NOW(), INTERVAL 48 HOUR);
  END IF;
END//
DELIMITER ;

-- =====================================================================
-- VIEW: Active Pending Reminders for Ministers & Sachivalayam Officers
-- =====================================================================
CREATE OR REPLACE VIEW `v_pending_officer_reminders` AS
SELECT
  c.id,
  c.citizen_name,
  c.dept_name,
  c.ward,
  c.subject,
  c.status,
  c.reminder_count,
  c.assigned_minister_id,
  c.assigned_sachivalayam_id,
  DATEDIFF(NOW(), c.created_at) AS days_pending,
  CASE WHEN DATEDIFF(NOW(), c.created_at) >= 2 THEN 'OVERDUE' ELSE 'ACTIVE' END AS urgency
FROM `complaints` c
WHERE c.status <> 'Rectified';

-- =====================================================================
-- CLEAN STRUCTURAL SEED DATA (Zero default demo citizen/user names!)
-- =====================================================================
INSERT INTO `departments` (`id`, `name_en`, `name_te`, `minister_id`, `email`) VALUES
  ('roads', 'Roads & Buildings Department (R&B), AP', 'రోడ్లు & భవనాల శాఖ (R&B), AP', NULL, 'minister.rb@ap.gov.in'),
  ('municipal', 'Municipal Administration & Urban Dev, AP', 'పురపాలక పరిపాలన & పట్టణాభివృద్ధి, AP', NULL, 'minister.maud@ap.gov.in'),
  ('water', 'Water Resources & Drinking Water, AP', 'నీటి వనరులు & త్రాగునీటి సరఫరా, AP', NULL, 'water.grievance@ap.gov.in'),
  ('electricity', 'Energy & Electricity (APSPDCL/APEPDCL)', 'విద్యుత్ & ఇంధన శాఖ', NULL, 'energy.grievance@ap.gov.in'),
  ('health', 'Health, Medical & Family Welfare, AP', 'ఆరోగ్య, వైద్య & కుటుంబ సంక్షేమం, AP', NULL, 'health.grievance@ap.gov.in'),
  ('welfare', 'Welfare Schemes & Civil Supplies, AP', 'సంక్షేమ పథకాలు & పౌరసరఫరాలు, AP', NULL, 'welfare.grievance@ap.gov.in'),
  ('education', 'School & Higher Education, AP', 'పాఠశాల & ఉన్నత విద్య శాఖ, AP', NULL, 'education.grievance@ap.gov.in'),
  ('agriculture', 'Agriculture & Farmers Welfare, AP', 'వ్యవసాయం & రైతు సంక్షేమ శాఖ, AP', NULL, 'agri.grievance@ap.gov.in'),
  ('central_railways', 'Ministry of Railways, Govt of India', 'రైల్వే మంత్రిత్వ శాఖ, భారత ప్రభుత్వం', NULL, 'railmadad@indianrailways.gov.in'),
  ('central_highways', 'Ministry of Road Transport & Highways (NHAI)', 'జాతీయ రహదారులు & రవాణా మంత్రిత్వ శాఖ', NULL, 'nhai.grievance@gov.in'),
  ('central_passport', 'Ministry of External Affairs (Passport Seva)', 'విదేశీ వ్యవహారాల మంత్రిత్వ శాఖ', NULL, 'cpv.grievance@mea.gov.in'),
  ('central_finance', 'Ministry of Finance (IT / GST / Banking)', 'ఆర్థిక మంత్రిత్వ శాఖ, భారత ప్రభుత్వం', NULL, 'cpgrams@finance.gov.in');

INSERT INTO `budget_departments` (`id`, `dept_en`, `dept_te`, `allocated_cr`, `released_cr`, `utilized_cr`, `rti_ref`, `fiscal_year`) VALUES
  ('BDG-WEL', 'Welfare & DBT Schemes', 'సంక్షేమం & DBT పథకాలు', 74500.00, 62800.00, 58420.00, 'RTI-AP-FIN-2026/014', '2026-27'),
  ('BDG-EDU', 'School & Higher Education', 'పాఠశాల & ఉన్నత విద్య', 31800.00, 27100.00, 24950.00, 'RTI-AP-FIN-2026/022', '2026-27'),
  ('BDG-HLT', 'Health & Family Welfare', 'ఆరోగ్య & కుటుంబ సంక్షేమం', 19250.00, 16400.00, 14890.00, 'RTI-AP-FIN-2026/031', '2026-27'),
  ('BDG-IRR', 'Water Resources & Polavaram', 'నీటి వనరులు & పోలవరం', 18100.00, 14200.00, 11960.00, 'RTI-AP-FIN-2026/045', '2026-27'),
  ('BDG-ROADS', 'Roads, Buildings & Palle Panduga', 'రోడ్లు, భవనాలు & పల్లె పండుగ', 12400.00, 10300.00, 8940.00, 'RTI-AP-FIN-2026/058', '2026-27'),
  ('BDG-MUN', 'Municipal & Urban Infrastructure', 'పురపాలక & పట్టణ మౌలిక వసతులు', 11650.00, 9400.00, 7820.00, 'RTI-AP-FIN-2026/063', '2026-27'),
  ('BDG-AGRI', 'Agriculture & Farmers Support', 'వ్యవసాయం & రైతు సహాయం', 14200.00, 12100.00, 11250.00, 'RTI-AP-FIN-2026/071', '2026-27'),
  ('BDG-ENG', 'Energy & Rural Electrification', 'విద్యుత్ & గ్రామీణ విద్యుద్దీకరణ', 13600.00, 11200.00, 10420.00, 'RTI-AP-FIN-2026/089', '2026-27');
