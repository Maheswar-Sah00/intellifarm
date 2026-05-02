/**
 * User Sync Service
 * 
 * Syncs Clerk user data to local database
 * This ensures we have phone numbers for SMS alerts
 */

import { getUserById, createUser, updateUser } from '@/db/queries/users';
import { clerkClient } from '@clerk/nextjs/server';
import { query } from '@/db/connection';

/**
 * Sync or create user in database from Clerk
 * This should be called whenever we need to ensure user exists in DB
 */
export async function syncUserFromClerk(clerkUserId: string): Promise<{ success: boolean; userId?: string; phone?: string; error?: string }> {
  try {
    // Get user data from Clerk
    const clerkUser = await clerkClient().users.getUser(clerkUserId);
    
    if (!clerkUser) {
      return { success: false, error: 'User not found in Clerk' };
    }

    // Extract phone number from Clerk user
    // Clerk stores phone numbers in primaryPhoneNumberId or phoneNumbers array
    let phoneNumber: string | null = null;
    
    if (clerkUser.primaryPhoneNumberId) {
      const phoneNumberObj = clerkUser.phoneNumbers?.find(
        (p) => p.id === clerkUser.primaryPhoneNumberId
      );
      phoneNumber = phoneNumberObj?.phoneNumber || null;
    } else if (clerkUser.phoneNumbers && clerkUser.phoneNumbers.length > 0) {
      // Fallback to first phone number
      phoneNumber = clerkUser.phoneNumbers[0].phoneNumber || null;
    }

    // Format phone number (remove + and spaces, keep only digits)
    if (phoneNumber) {
      phoneNumber = phoneNumber.replace(/[\s\+]/g, '');
      // Remove country code if it's +91 (Indian numbers)
      if (phoneNumber.startsWith('91') && phoneNumber.length === 12) {
        phoneNumber = phoneNumber.substring(2);
      }
    }

    // Get user's name
    const userName = clerkUser.firstName || clerkUser.lastName 
      ? `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim()
      : clerkUser.username || undefined;

    // Get user's preferred language (default to English)
    const language = 'en'; // Could be extended to get from Clerk metadata

    // Check if user exists in database
    let dbUser;
    try {
      dbUser = await getUserById(clerkUserId);
    } catch (error: any) {
      // User doesn't exist or database error
      if (error?.code === '3D000' || error?.code === '42P01' || error?.message?.includes('does not exist')) {
        dbUser = null;
      } else {
        throw error;
      }
    }

    if (dbUser) {
      // Update existing user if phone number changed or missing
      if (phoneNumber && (!dbUser.phone || dbUser.phone !== phoneNumber)) {
        // Update phone number directly in database
        await query(
          'UPDATE users SET phone = $1, name = $2, language = $3, updated_at = CURRENT_TIMESTAMP WHERE id = $4',
          [phoneNumber, userName || dbUser.name, language, clerkUserId]
        );
      } else {
        // Just update name and language if phone exists
        await updateUser(clerkUserId, {
          name: userName,
          language: language,
        });
      }
      
      return {
        success: true,
        userId: clerkUserId,
        phone: phoneNumber || dbUser.phone || undefined,
      };
    } else {
      // Create new user - need to use Clerk ID as the user ID
      if (!phoneNumber) {
        // If no phone number, we still create the user but log a warning
        console.warn(`No phone number found for Clerk user ${clerkUserId}. SMS alerts will not work.`);
        // We need a phone number, so we'll use a placeholder that won't work
        phoneNumber = '0000000000';
      }
      
      // Create user with Clerk ID as the user ID
      try {
        await query(
          `INSERT INTO users (id, phone, name, language, verified, created_at, updated_at)
           VALUES ($1, $2, $3, $4, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
           ON CONFLICT (id) DO UPDATE SET phone = $2, name = $3, language = $4, updated_at = CURRENT_TIMESTAMP`,
          [clerkUserId, phoneNumber, userName || null, language]
        );
        
        return {
          success: true,
          userId: clerkUserId,
          phone: phoneNumber,
        };
      } catch (error: any) {
        // If database doesn't exist, return the phone number anyway
        if (error?.code === '3D000' || error?.code === '42P01' || error?.message?.includes('does not exist')) {
          console.warn('Database unavailable, returning phone number from Clerk only');
          return {
            success: true,
            userId: clerkUserId,
            phone: phoneNumber || undefined,
          };
        }
        throw error;
      }
    }
  } catch (error: any) {
    console.error('Error syncing user from Clerk:', error);
    return {
      success: false,
      error: error.message || 'Failed to sync user',
    };
  }
}

/**
 * Ensure user exists in database before operations
 * Call this before creating farms or other user-dependent operations
 */
export async function ensureUserExists(clerkUserId: string): Promise<string | null> {
  try {
    const result = await syncUserFromClerk(clerkUserId);
    if (result.success) {
      return result.userId || clerkUserId;
    }
    return null;
  } catch (error) {
    console.error('Error ensuring user exists:', error);
    return null;
  }
}
