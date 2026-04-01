-- Run this in Supabase SQL Editor
-- Adds GST toggle to invoices, T&C and template preference to profiles, and creates vendors table

-- 1. Invoice GST toggle
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS include_gst boolean DEFAULT true;

-- 2. Profile: Invoice T&C and template preference
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS invoice_tc text DEFAULT '';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS invoice_template text DEFAULT 'classic';

-- 3. Vendors table
CREATE TABLE IF NOT EXISTS vendors (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  phone text DEFAULT '',
  email text DEFAULT '',
  address text DEFAULT '',
  gst_number text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- RLS for vendors
ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own vendors" ON vendors
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_vendors_user_id ON vendors(user_id);
