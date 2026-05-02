-- Migration: Add satellite imagery support to satellite_data table
-- This migration adds columns to store satellite imagery URLs and tile information

-- Add imagery_url column for storing satellite image URLs
ALTER TABLE satellite_data 
ADD COLUMN IF NOT EXISTS imagery_url TEXT;

-- Add tile_info column for storing Google Earth Engine tile configuration (JSONB)
ALTER TABLE satellite_data 
ADD COLUMN IF NOT EXISTS tile_info JSONB;

-- Add index on imagery_url for faster lookups
CREATE INDEX IF NOT EXISTS idx_satellite_data_imagery_url ON satellite_data(imagery_url) WHERE imagery_url IS NOT NULL;

-- Add index on tile_info for faster JSONB queries
CREATE INDEX IF NOT EXISTS idx_satellite_data_tile_info ON satellite_data USING GIN(tile_info) WHERE tile_info IS NOT NULL;

-- Add comment to document the new columns
COMMENT ON COLUMN satellite_data.imagery_url IS 'URL to cached satellite imagery or tile endpoint for the specific date';
COMMENT ON COLUMN satellite_data.tile_info IS 'Google Earth Engine tile configuration (zoom, bounds, URL) stored as JSON';

