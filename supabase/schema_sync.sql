-- Run this in Supabase SQL Editor to bring an existing project
-- up to the schema expected by the current app version.
-- Safe to run multiple times.

ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS registered_address text DEFAULT '';

ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS invoice_tc text DEFAULT '';

ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS invoice_template text DEFAULT 'classic';

ALTER TABLE invoices
ADD COLUMN IF NOT EXISTS transaction_id text;

ALTER TABLE invoices
ADD COLUMN IF NOT EXISTS remarks text;

ALTER TABLE invoices
ADD COLUMN IF NOT EXISTS discount numeric DEFAULT 0;

ALTER TABLE invoices
ADD COLUMN IF NOT EXISTS include_gst boolean DEFAULT true;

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

ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'vendors'
      AND policyname = 'Users can manage own vendors'
  ) THEN
    CREATE POLICY "Users can manage own vendors" ON public.vendors
      FOR ALL
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_invoices_transaction_id ON invoices(transaction_id);
CREATE INDEX IF NOT EXISTS idx_vendors_user_id ON vendors(user_id);
