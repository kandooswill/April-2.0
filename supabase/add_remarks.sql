-- Run this in Supabase SQL Editor to add new columns
-- Safe to run multiple times

ALTER TABLE invoices ADD COLUMN IF NOT EXISTS transaction_id text;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS remarks text;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS discount numeric DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_invoices_transaction_id ON invoices(transaction_id);
