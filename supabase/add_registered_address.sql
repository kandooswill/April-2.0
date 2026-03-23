-- Supabase Migration
-- Add registered_address to profiles table

ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS registered_address text DEFAULT '';
