import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClerkAuth } from '@/backend/middleware/clerk';
import { getUserById, updateUser } from '@/backend/db/queries/users';
import { query } from '@/backend/db/connection';

const updatePhoneSchema = z.object({
  phone: z.string().regex(/^[0-9]{10}$/, 'Phone number must be exactly 10 digits'),
});

/**
 * GET - Check if user has phone number
 */
export async function GET(request: NextRequest) {
  try {
    const userId = await requireClerkAuth();
    
    try {
      const user = await getUserById(userId);
      if (!user) {
        return NextResponse.json({ hasPhone: false, phone: null });
      }
      
      const hasPhone = user.phone && user.phone !== '0000000000' && user.phone.length === 10;
      return NextResponse.json({
        hasPhone,
        phone: hasPhone ? user.phone : null,
      });
    } catch (error: any) {
      // If database doesn't exist, return false (client can check localStorage)
      if (error?.code === '3D000' || error?.code === '42P01' || error?.message?.includes('does not exist')) {
        // Note: Client-side code should check localStorage as fallback
        return NextResponse.json({ hasPhone: false, phone: null, offline: true });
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
    console.error('Get user phone error:', error);
    return NextResponse.json(
      { error: 'Failed to get user phone', message: error?.message },
      { status: 500 }
    );
  }
}

/**
 * POST - Update user phone number
 */
export async function POST(request: NextRequest) {
  try {
    const userId = await requireClerkAuth();
    const body = await request.json();
    const { phone } = updatePhoneSchema.parse(body);

    try {
      // Check if user exists
      let user = await getUserById(userId);
      
      if (!user) {
        // Create user if doesn't exist
        try {
          await query(
            `INSERT INTO users (id, phone, name, language, verified, created_at, updated_at)
             VALUES ($1, $2, $3, $4, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
             ON CONFLICT (id) DO UPDATE SET phone = $2, updated_at = CURRENT_TIMESTAMP`,
            [userId, phone, null, 'en']
          );
          user = await getUserById(userId);
        } catch (dbError: any) {
          if (dbError?.code === '3D000' || dbError?.code === '42P01' || dbError?.message?.includes('does not exist')) {
            return NextResponse.json(
              { error: 'Database not available' },
              { status: 503 }
            );
          }
          throw dbError;
        }
      } else {
        // Update existing user
        await updateUser(userId, { phone });
      }

      return NextResponse.json({
        success: true,
        phone,
        message: 'Phone number updated successfully',
      });
    } catch (error: any) {
      if (error?.code === '3D000' || error?.code === '42P01' || error?.message?.includes('does not exist')) {
        // Database not available - return success anyway so client can use localStorage
        // The client-side code will handle localStorage fallback
        return NextResponse.json({
          success: true,
          phone,
          message: 'Phone number saved locally (database unavailable)',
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
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid phone number', details: error.errors },
        { status: 400 }
      );
    }
    
    console.error('Update phone error:', error);
    return NextResponse.json(
      { error: 'Failed to update phone number', message: error?.message },
      { status: 500 }
    );
  }
}
