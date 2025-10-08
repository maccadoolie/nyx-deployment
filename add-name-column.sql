-- ============================================
-- ADD NAME COLUMN TO EXISTING PROFILES TABLE
-- ============================================
-- Run this in Supabase SQL Editor if you already created the profiles table
-- This adds the 'name' field to store user names

-- Add name column (allows NULL initially)
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS name TEXT;

-- Update any existing users to have a default name (optional)
-- Remove this section if you want to manually update existing users
UPDATE public.profiles
SET name = 'User' 
WHERE name IS NULL;

-- Make name required for future inserts
ALTER TABLE public.profiles
ALTER COLUMN name SET NOT NULL;

-- Success!
-- You can now sign up with a name field ✨
