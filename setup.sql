-- ============================================================
-- MySQL Setup Script for Multi-Tenant Product Management App
-- Run this once to create both company databases
-- ============================================================

-- ── Company A Database ──────────────────────────────────────
CREATE DATABASE IF NOT EXISTS company_a_db;
USE company_a_db;

CREATE TABLE IF NOT EXISTS users (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  username    VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,
  company_id  VARCHAR(50)  NOT NULL DEFAULT 'company_a',
  created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(200)  NOT NULL,
  description  TEXT,
  image_url    VARCHAR(500),
  company_id   VARCHAR(50)   NOT NULL DEFAULT 'company_a',
  created_by   INT,
  created_at   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Sample user for Company A (password: "password123")
INSERT IGNORE INTO users (username, email, password, company_id)
VALUES ('Alice Admin', 'alice@companya.com',
        '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lHHi',
        'company_a');

-- ── Company B Database ──────────────────────────────────────
CREATE DATABASE IF NOT EXISTS company_b_db;
USE company_b_db;

CREATE TABLE IF NOT EXISTS users (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  username    VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,
  company_id  VARCHAR(50)  NOT NULL DEFAULT 'company_b',
  created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(200)  NOT NULL,
  description  TEXT,
  image_url    VARCHAR(500),
  company_id   VARCHAR(50)   NOT NULL DEFAULT 'company_b',
  created_by   INT,
  created_at   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Sample user for Company B (password: "password123")
INSERT IGNORE INTO users (username, email, password, company_id)
VALUES ('Bob Manager', 'bob@companyb.com',
        '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lHHi',
        'company_b');

-- ── Verify ───────────────────────────────────────────────────
SELECT 'Setup complete!' AS status;
SELECT 'company_a_db' AS db, COUNT(*) AS users FROM company_a_db.users
UNION ALL
SELECT 'company_b_db' AS db, COUNT(*) AS users FROM company_b_db.users;
