-- Run this in Supabase SQL Editor to add transaction_id and remarks columns
-- Safe to run even if columns already exist

ALTER TABLE invoices ADD COLUMN IF NOT EXISTS transaction_id text;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS remarks text;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_invoices_transaction_id ON invoices(transaction_id);
