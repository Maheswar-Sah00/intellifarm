import { NextRequest, NextResponse } from 'next/server';
import { requireClerkAuth } from '@/backend/middleware/clerk';
import { query } from '@/backend/db/connection';
import { readdir, unlink, stat } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

const UPLOAD_DIR = process.env.UPLOAD_DIR || './frontend/public/uploads';

/**
 * DELETE - Delete user account and all associated data
 * This will:
 * 1. Delete all farms (which cascades to alerts, activities, scheduled_actions, ml_results)
 * 2. Delete all uploaded photos/files
 * 3. Delete the user record
 * 4. Return success (Clerk account deletion is handled on the client side)
 */
export async function DELETE(request: NextRequest) {
  try {
    const userId = await requireClerkAuth();
    
    try {
      // Get all farms for this user to find associated photos
      const farmsResult = await query(
        'SELECT id FROM farms WHERE user_id = $1',
        [userId]
      );
      const farmIds = farmsResult.rows.map((row: any) => row.id);
      
      // Get all photo URLs from ml_results for these farms
      const photosResult = await query(
        'SELECT image_url FROM ml_results WHERE farm_id = ANY($1::uuid[])',
        [farmIds]
      );
      
      // Get all photo URLs from activities for these farms
      const activitiesResult = await query(
        'SELECT photo_url FROM activities WHERE farm_id = ANY($1::uuid[]) AND photo_url IS NOT NULL',
        [farmIds]
      );
      
      // Collect all photo URLs
      const photoUrls = [
        ...photosResult.rows.map((row: any) => row.image_url),
        ...activitiesResult.rows.map((row: any) => row.photo_url),
      ].filter((url): url is string => url && typeof url === 'string' && url.startsWith('/uploads/'));
      
      // Delete photo files from filesystem
      if (photoUrls.length > 0 && existsSync(UPLOAD_DIR)) {
        try {
          const files = await readdir(UPLOAD_DIR);
          for (const photoUrl of photoUrls) {
            const filename = photoUrl.replace('/uploads/', '');
            const filepath = join(UPLOAD_DIR, filename);
            
            try {
              const fileStat = await stat(filepath);
              if (fileStat.isFile()) {
                await unlink(filepath);
              }
            } catch (fileError: any) {
              // File might not exist, continue
              console.warn(`Could not delete file ${filepath}:`, fileError.message);
            }
          }
        } catch (dirError: any) {
          console.warn('Could not access upload directory:', dirError.message);
        }
      }
      
      // Delete user record (this will cascade delete all related data due to ON DELETE CASCADE)
      // The database schema has CASCADE deletes set up, so deleting the user will automatically
      // delete: farms, alerts, activities, scheduled_actions, ml_results
      // Note: weather_data, satellite_data, and irrigation_data use ON DELETE SET NULL, so we need to clean those separately
      
      // First, delete weather_data, satellite_data, and irrigation_data associated with user's farms
      await query(
        'DELETE FROM weather_data WHERE farm_id = ANY($1::uuid[])',
        [farmIds]
      );
      
      await query(
        'DELETE FROM satellite_data WHERE farm_id = ANY($1::uuid[])',
        [farmIds]
      );
      
      await query(
        'DELETE FROM irrigation_data WHERE farm_id = ANY($1::uuid[])',
        [farmIds]
      );
      
      // Now delete the user (this will cascade delete farms and all related data)
      await query(
        'DELETE FROM users WHERE id = $1',
        [userId]
      );
      
      return NextResponse.json({
        success: true,
        message: 'Account and all associated data deleted successfully',
        deletedPhotos: photoUrls.length,
      });
    } catch (error: any) {
      // If database doesn't exist, return success anyway
      if (error?.code === '3D000' || error?.code === '42P01' || error?.message?.includes('does not exist')) {
        return NextResponse.json({
          success: true,
          message: 'Account deletion requested (database unavailable)',
          offline: true,
        });
      }
      throw error;
    }
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    console.error('Delete account error:', error);
    return NextResponse.json(
      { error: 'Failed to delete account', message: error?.message },
      { status: 500 }
    );
  }
}
