-- Add tax configuration columns to profiles table
-- Run this in your Supabase SQL Editor or via Supabase CLI

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS tax_type TEXT DEFAULT 'sgst_cgst';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS sgst_rate NUMERIC DEFAULT 9;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS cgst_rate NUMERIC DEFAULT 9;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS igst_rate NUMERIC DEFAULT 18;
