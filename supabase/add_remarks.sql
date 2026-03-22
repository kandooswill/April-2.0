-- Run this in Supabase SQL Editor to add the remarks column
-- This is safe to run even if you've already set up your database

ALTER TABLE invoices ADD COLUMN IF NOT EXISTS remarks text;
