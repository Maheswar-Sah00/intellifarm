-- Migration to change user_id from UUID to TEXT for Clerk compatibility
-- This allows Clerk user IDs (like "user_xxx") to be stored

-- Drop foreign key constraint first
ALTER TABLE farms DROP CONSTRAINT IF EXISTS farms_user_id_fkey;

-- Change user_id column type from UUID to TEXT
ALTER TABLE farms ALTER COLUMN user_id TYPE TEXT;

-- Recreate index (it should still work with TEXT)
-- Index already exists, but we'll ensure it's there
CREATE INDEX IF NOT EXISTS idx_farms_user_id ON farms(user_id);

-- Do the same for other tables that reference user_id if they exist
-- (Currently only farms table has user_id, but this is future-proof)
