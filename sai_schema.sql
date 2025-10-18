
-- ======================================================
--  Solusi AC Indonesia (SAI) - MySQL Schema & Seed Data
--  Compatible: MySQL 8.0+
--  Author: ChatGPT
--  Generated: 2025-10-17 04:53:42
-- ======================================================

-- ---------- 0) OPTIONAL: create DB user (run as root) ----------
-- CREATE USER 'sai'@'localhost' IDENTIFIED BY 'sai_password_strong';
-- GRANT ALL PRIVILEGES ON sai_app.* TO 'sai'@'localhost';
-- FLUSH PRIVILEGES;

-- ---------- 1) Create Database ----------
DROP DATABASE IF EXISTS sai_app;
CREATE DATABASE sai_app CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE sai_app;

-- ---------- 2) Core Tables ----------

-- 2.1 Users (for login)
CREATE TABLE users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,    -- store bcrypt/argon2 hash from app layer
  role          ENUM('admin','staff','tech') NOT NULL DEFAULT 'admin',
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

-- 2.2 Technicians
CREATE TABLE technicians (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name            VARCHAR(120) NOT NULL,
  role_title      VARCHAR(80)  NOT NULL,        -- e.g., 'Teknisi', 'Teknisi Senior', 'Asisten Teknisi'
  status          ENUM('available','busy') NOT NULL DEFAULT 'available',
  dob             DATE NULL,
  education       VARCHAR(40)  NULL,            -- 'SMK','D3', etc.
  photo_url       VARCHAR(255) NULL,
  origin_city     VARCHAR(100) NULL,
  origin_address  VARCHAR(255) NULL,
  domicile_city   VARCHAR(100) NULL,
  domicile_address VARCHAR(255) NULL,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX (status),
  INDEX (name)
) ENGINE=InnoDB;

-- 2.3 Technician job history (many-to-one with technicians)
CREATE TABLE tech_job_history (
  id        INT UNSIGNED NOT NULL AUTO_INCREMENT,
  tech_id   INT UNSIGNED NOT NULL,
  job       VARCHAR(200) NOT NULL,
  job_date  DATE NOT NULL,
  note      VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_job_tech FOREIGN KEY (tech_id) REFERENCES technicians(id) ON DELETE CASCADE,
  INDEX (job_date)
) ENGINE=InnoDB;

-- 2.4 Inventory
CREATE TABLE inventory_items (
  id        INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name      VARCHAR(160) NOT NULL,
  quantity  INT NOT NULL DEFAULT 0,
  unit      VARCHAR(24) NOT NULL,             -- e.g., 'Pcs','Unit','Meter','Tabung'
  location  VARCHAR(100) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX (name),
  INDEX (location)
) ENGINE=InnoDB;

-- 2.5 Vouchers
CREATE TABLE vouchers (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code           VARCHAR(40) NOT NULL UNIQUE,
  discount_value DECIMAL(10,2) NOT NULL,
  discount_type  ENUM('percent','nominal') NOT NULL DEFAULT 'percent',
  expires_at     DATETIME NOT NULL,
  status         ENUM('Aktif','Akan habis','Nonaktif') NOT NULL DEFAULT 'Aktif',
  description    TEXT NULL,
  quota          INT NULL,                           -- optional
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX (status),
  INDEX (expires_at)
) ENGINE=InnoDB;

-- 2.6 Transactions (simplified; adapt as needed)
CREATE TABLE transactions (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  trx_code      VARCHAR(24) NOT NULL UNIQUE,      -- e.g., 'TRX-1018'
  customer_name VARCHAR(120) NULL,
  total_amount  DECIMAL(12,2) NOT NULL DEFAULT 0,
  status        ENUM('Pre Order','Pending','Payment','Refund','Done','Deleted') NOT NULL DEFAULT 'Pending',
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX (status),
  INDEX (created_at)
) ENGINE=InnoDB;

-- 2.7 Generic History (as shown by the "History" section in UI)
CREATE TABLE app_history (
  id        BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  category  VARCHAR(40) NOT NULL,       -- e.g., 'Voucher','Transaksi','Teknisi','Inventory'
  name      VARCHAR(200) NOT NULL,      -- label shown in UI
  ts        DATETIME NOT NULL,          -- time
  description TEXT NULL,
  extra     JSON NULL,                  -- optional extra detail (file path, etc.)
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX (category),
  INDEX (ts)
) ENGINE=InnoDB;

-- ---------- 3) Views (optional convenience) ----------

-- 3.1 Simple view to see technicians with latest job date
CREATE OR REPLACE VIEW v_technicians_last_job AS
SELECT t.id,
       t.name,
       t.role_title,
       t.status,
       MAX(h.job_date) AS last_job_date
FROM technicians t
LEFT JOIN tech_job_history h ON h.tech_id = t.id
GROUP BY t.id, t.name, t.role_title, t.status;

-- ---------- 4) Seed Data (sample/demo) ----------

-- 4.1 Admin user
-- Password here is plain for demo; REPLACE with real bcrypt/argon2 hash from your backend.
INSERT INTO users (name, email, password_hash, role) VALUES
('Admin 1', 'admin@solusiac.co.id', '$2y$10$replace_this_with_real_bcrypt_hash', 'admin');

-- 4.2 Technicians (from mock data in UI)
INSERT INTO technicians
(name, role_title, status, dob, education, photo_url, origin_city, origin_address, domicile_city, domicile_address)
VALUES
('Fajar Pratama', 'Teknisi', 'available', STR_TO_DATE('12-05-1996','%d-%m-%Y'), 'SMK', NULL, 'Bandung', 'Jl. Melati No.1', 'Jakarta', 'Jl. Merpati No.2'),
('Rizky Saputra', 'Teknisi Senior', 'busy', STR_TO_DATE('03-03-1992','%d-%m-%Y'), 'D3', NULL, 'Yogyakarta', 'Jl. Kenanga 7', 'Yogyakarta', 'Jl. Kenanga 7'),
('Ahmad Rafi', 'Teknisi', 'available', STR_TO_DATE('22-02-1998','%d-%m-%Y'), 'SMK', NULL, 'Malang', 'Jl. Teratai 12', 'Malang', 'Jl. Teratai 12'),
('Bagus Wirawan', 'Teknisi Lapangan', 'busy', STR_TO_DATE('14-07-1995','%d-%m-%Y'), 'SMA', NULL, 'Bekasi', 'Jl. Mawar 9', 'Bekasi', 'Jl. Mawar 9'),
('Dewi Rahma', 'Teknisi AC Split', 'available', STR_TO_DATE('11-11-1997','%d-%m-%Y'), 'D3', NULL, 'Semarang', 'Jl. Sudirman 10', 'Semarang', 'Jl. Sudirman 10'),
('Sari Putri', 'Asisten Teknisi', 'available', STR_TO_DATE('28-08-2000','%d-%m-%Y'), 'SMK', NULL, 'Bandar Lampung', 'Jl. Dahlia 5', 'Bandar Lampung', 'Jl. Dahlia 5');

-- job history
INSERT INTO tech_job_history (tech_id, job, job_date, note) VALUES
(1, 'Pasang AC 1PK',      STR_TO_DATE('10-10-2025','%d-%m-%Y'), 'Unit kamar 2'),
(1, 'Service berkala',    STR_TO_DATE('08-10-2025','%d-%m-%Y'), NULL),
(2, 'Cek kebocoran freon',STR_TO_DATE('07-10-2025','%d-%m-%Y'), NULL),
(2, 'Ganti kapasitor',    STR_TO_DATE('05-10-2025','%d-%m-%Y'), 'Outdoor 1PK'),
(3, 'Pemasangan ducting', STR_TO_DATE('06-10-2025','%d-%m-%Y'), NULL),
(4, 'Perbaikan PCB',      STR_TO_DATE('04-10-2025','%d-%m-%Y'), NULL),
(5, 'Inspeksi unit kantor',STR_TO_DATE('03-10-2025','%d-%m-%Y'), NULL),
(6, 'Instalasi pipa tembaga',STR_TO_DATE('02-10-2025','%d-%m-%Y'), NULL);

-- 4.3 Inventory
INSERT INTO inventory_items (name, quantity, unit, location) VALUES
('Freon R32 3kg', 12, 'Tabung', 'Gudang Pusat'),
('Kapasitor 35µF', 2, 'Pcs', 'Gudang Pusat'),
('Thermistor', 14, 'Pcs', 'Workshop A'),
('PCB Indoor AC', 3, 'Unit', 'Gudang Cabang'),
('Fan Motor 1/4HP', 7, 'Unit', 'Workshop A'),
('Pipa Tembaga 1/4', 45, 'Meter', 'Gudang Pusat'),
('Pipa Tembaga 3/8', 30, 'Meter', 'Gudang Pusat'),
('Refrigerant R410', 5, 'Tabung', 'Gudang Cabang'),
('Kabel NYM 2x1.5mm', 120, 'Meter', 'Gudang Pusat'),
('Drain Hose 3/4\"', 60, 'Meter', 'Gudang Pusat');

-- 4.4 Vouchers (match UI demo)
INSERT INTO vouchers (code, discount_value, discount_type, expires_at, status, description, quota) VALUES
('HEMAT10', 10.00, 'percent', '2025-12-31 00:00:00', 'Aktif', 'Diskon 10% semua jasa', NULL),
('ANNUAL25', 25.00, 'percent', '2025-10-31 00:00:00', 'Akan habis', 'Diskon 25% langganan tahunan', NULL);

-- 4.5 Transactions & History examples
INSERT INTO transactions (trx_code, customer_name, total_amount, status, created_at) VALUES
('TRX-1018', 'PT. Nusantara', 1500000.00, 'Refund',   '2025-10-09 10:00:00'),
('TRX-1017', 'CV. Maju Jaya',  950000.00, 'Payment',  '2025-10-08 14:20:00'),
('TRX-1016', 'Bpk. Andi',      350000.00, 'Deleted',  '2025-10-07 09:30:00');

INSERT INTO app_history (category, name, ts, description)
VALUES
('Transaksi', 'TRX-1018 • Refund sebagian', '2025-10-09 10:00:00', NULL),
('Transaksi', 'TRX-1017 • Penyesuaian pembayaran', '2025-10-08 14:20:00', NULL),
('Transaksi', 'TRX-1016 • Diajukan hapus (duplikasi)', '2025-10-07 09:30:00', NULL),
('Voucher',   CONCAT(DATE_FORMAT(NOW(), '%Y-%m-%d'), ' • Buat voucher HEMAT10'), NOW(), '10% • Exp 2025-12-31 00:00'),
('Voucher',   CONCAT(DATE_FORMAT(NOW(), '%Y-%m-%d'), ' • Buat voucher ANNUAL25'), NOW(), '25% • Exp 2025-10-31 00:00');

-- ---------- 5) Helpful routines ----------

-- 5.1 Function to compute human-readable discount label
DROP FUNCTION IF EXISTS f_voucher_label;
DELIMITER $$
CREATE FUNCTION f_voucher_label(p_value DECIMAL(10,2), p_type ENUM('percent','nominal'))
RETURNS VARCHAR(50) DETERMINISTIC
BEGIN
  RETURN CASE p_type
    WHEN 'percent' THEN CONCAT(TRIM(TRAILING '.00' FROM FORMAT(p_value,2,'id_ID')), '%')
    ELSE CONCAT('Rp ', TRIM(TRAILING ',00' FROM FORMAT(p_value,2,'id_ID')))
  END;
END$$
DELIMITER ;

-- 5.2 Procedure to add a voucher safely (checks duplicate code)
DROP PROCEDURE IF EXISTS sp_add_voucher;
DELIMITER $$
CREATE PROCEDURE sp_add_voucher(
  IN p_code VARCHAR(40),
  IN p_value DECIMAL(10,2),
  IN p_type ENUM('percent','nominal'),
  IN p_expires DATETIME,
  IN p_desc TEXT,
  IN p_quota INT
)
BEGIN
  IF EXISTS(SELECT 1 FROM vouchers WHERE code = p_code) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kode voucher sudah ada';
  END IF;
  INSERT INTO vouchers(code, discount_value, discount_type, expires_at, status, description, quota)
  VALUES (UPPER(p_code), p_value, p_type, p_expires, 'Aktif', p_desc, p_quota);
  INSERT INTO app_history(category, name, ts, description)
  VALUES ('Voucher', CONCAT(DATE_FORMAT(NOW(), '%Y-%m-%d'), ' • Buat voucher ', UPPER(p_code)), NOW(),
          CONCAT(f_voucher_label(p_value, p_type), ' • Exp ', DATE_FORMAT(p_expires,'%Y-%m-%d %H:%i')));
END$$
DELIMITER ;

-- 5.3 Procedure to update voucher expiry
DROP PROCEDURE IF EXISTS sp_update_voucher_expiry;
DELIMITER $$
CREATE PROCEDURE sp_update_voucher_expiry(
  IN p_code VARCHAR(40),
  IN p_expires DATETIME
)
BEGIN
  UPDATE vouchers SET expires_at = p_expires WHERE code = p_code;
  INSERT INTO app_history(category, name, ts, description)
  VALUES ('Voucher', CONCAT('Ubah waktu voucher ', UPPER(p_code)), NOW(),
          CONCAT('Exp ', DATE_FORMAT(p_expires,'%Y-%m-%d %H:%i')));
END$$
DELIMITER ;

-- 5.4 Procedure to delete voucher by code
DROP PROCEDURE IF EXISTS sp_delete_voucher;
DELIMITER $$
CREATE PROCEDURE sp_delete_voucher(IN p_code VARCHAR(40))
BEGIN
  DELETE FROM vouchers WHERE code = p_code;
  INSERT INTO app_history(category, name, ts, description)
  VALUES ('Voucher', CONCAT('Hapus voucher ', UPPER(p_code)), NOW(), NULL);
END$$
DELIMITER ;

-- 5.5 Simple helper to search inventory by keyword
DROP PROCEDURE IF EXISTS sp_search_inventory;
DELIMITER $$
CREATE PROCEDURE sp_search_inventory(IN p_q VARCHAR(100))
BEGIN
  SELECT * FROM inventory_items
  WHERE name LIKE CONCAT('%', p_q, '%')
     OR location LIKE CONCAT('%', p_q, '%')
     OR CAST(quantity AS CHAR) LIKE CONCAT('%', p_q, '%')
     OR unit LIKE CONCAT('%', p_q, '%')
  ORDER BY name ASC;
END$$
DELIMITER ;

-- ---------- 6) Example Queries (copy to cmd as needed) ----------
-- List technicians available
--   SELECT id,name,role_title,status FROM technicians WHERE status='available' ORDER BY name;
-- Search inventory
--   CALL sp_search_inventory('pipa');
-- Add voucher safely
--   CALL sp_add_voucher('HEMAT20', 20.00, 'percent', '2026-12-31 00:00:00', 'Diskon 20% akhir tahun', 100);
-- Update voucher time
--   CALL sp_update_voucher_expiry('HEMAT10', '2026-01-31 00:00:00');
-- Delete voucher
--   CALL sp_delete_voucher('ANNUAL25');

-- ---------- 7) Notes ----------
-- • For login: generate a strong bcrypt/argon2 hash in your backend and store in users.password_hash.
-- • Frontend (HTML/JS) should call an API to validate credentials and create a session/token.
-- • This SQL is safe to SOURCE in MySQL CLI.
-- • Adapt enum/status values as your business flow grows.
