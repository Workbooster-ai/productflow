-- Migration: Add Start Date and Remove Demo Flow
-- Run this migration on your database

-- 1. Add start_date column to products
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS start_date DATE;

-- 2. Remove demo_flow column (optional, but requested to remove)
-- We can drop it to keep the schema clean
ALTER TABLE products 
DROP COLUMN IF EXISTS demo_flow;
