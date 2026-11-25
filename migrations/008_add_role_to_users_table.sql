-- Migration 008: Add role column to users table for Authentication & Authorization (RBAC)
-- Supported roles: 'admin', 'user', 'alumni', 'employer'
-- Assigns 'admin' role to Dilara ('dilara') and system administrator ('admin')

ALTER TABLE users ADD COLUMN role VARCHAR(30) NOT NULL DEFAULT 'user' AFTER phone;

INSERT IGNORE INTO users (username, email, password, phone, role)
VALUES ('dilara', 'dilara@alumni.com', 'test123', '555-0002', 'admin');

UPDATE users SET role = 'admin' WHERE username IN ('dilara', 'admin');
