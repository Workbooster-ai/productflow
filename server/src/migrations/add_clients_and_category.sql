-- Migration: Add Product Category and Clients Master
-- Run this migration on your database

-- 1. Create clients table
CREATE TABLE IF NOT EXISTS clients (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  contact_email VARCHAR(255),
  contact_phone VARCHAR(50),
  notes TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Add category and client_id to products table
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS category VARCHAR(50) DEFAULT 'saas_standard' 
CHECK (category IN ('platform_base', 'platform_custom', 'saas_standard'));

ALTER TABLE products 
ADD COLUMN IF NOT EXISTS client_id INTEGER REFERENCES clients(id);

-- 3. Migrate existing client_name data to clients table (optional manual step)
-- INSERT INTO clients (name) SELECT DISTINCT client_name FROM products WHERE client_name IS NOT NULL AND client_name != '';
-- UPDATE products p SET client_id = (SELECT c.id FROM clients c WHERE c.name = p.client_name);
