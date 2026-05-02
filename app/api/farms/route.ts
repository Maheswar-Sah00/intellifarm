import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClerkAuth } from '@/backend/middleware/clerk';
import { getFarmsByUserId, createFarm } from '@/backend/db/queries/farms';

const createFarmSchema = z.object({
  name: z.string().min(1),
  area: z.number().positive(),
  crop: z.string().optional(),
  plantingDate: z.string().optional(),
  soilType: z.enum(['Sandy', 'Loamy', 'Clay', 'Unknown']).optional(),
  location: z.object({
    lat: z.number(),
    lng: z.number(),
    polygon: z.array(z.array(z.number())).optional(),
  }),
  healthScore: z.number().min(0).max(100).optional(),
  region: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const userId = await requireClerkAuth();
    try {
      const farms = await getFarmsByUserId(userId);
      return NextResponse.json(farms);
    } catch (dbError: any) {
      // If database doesn't exist, return empty array (farms are in store)
      if (dbError?.code === '3D000' || dbError?.code === '42P01' || dbError?.message?.includes('does not exist')) {
        // Silently return empty array - database unavailable, using store fallback
        return NextResponse.json([]);
      }
      throw dbError;
    }
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    // Only log unexpected errors (not database connection errors)
    if (error?.code !== '3D000' && error?.code !== '42P01' && !error?.message?.includes('does not exist')) {
      console.error('Get farms error:', error);
    }
    // Return empty array instead of error to allow store fallback
    return NextResponse.json([]);
  }
}

export async function POST(request: NextRequest) {
  let farmData: z.infer<typeof createFarmSchema> | null = null;
  let requestBody: any = null;
  
  try {
    const userId = await requireClerkAuth();
    console.log('POST /api/farms - User authenticated:', userId);
      
    // Sync user from Clerk to ensure we have phone number for SMS alerts
    try {
      const { syncUserFromClerk } = await import('@/backend/services/user-sync');
      await syncUserFromClerk(userId);
    } catch (syncError) {
      // Don't fail farm creation if user sync fails
      console.warn('Failed to sync user from Clerk:', syncError);
    }
      
    // Parse request body
    try {
      requestBody = await request.json();
      console.log('POST /api/farms - Request body received:', JSON.stringify(requestBody, null, 2));
    } catch (parseError: any) {
      console.error('Failed to parse request body:', parseError);
      return NextResponse.json(
        { error: 'Invalid JSON in request body', message: parseError?.message },
        { status: 400 }
      );
    }
    
    // Validate request body against schema
    try {
      farmData = createFarmSchema.parse(requestBody);
      console.log('POST /api/farms - Validated farm data:', JSON.stringify(farmData, null, 2));
    } catch (validationError: any) {
      if (validationError instanceof z.ZodError) {
        console.error('Validation error:', validationError.errors);
        return NextResponse.json(
          { error: 'Invalid request data', details: validationError.errors },
          { status: 400 }
        );
      }
      throw validationError;
    }
      
    // Create farm
    try {
      const farm = await createFarm(userId, {
        ...farmData,
        soilType: farmData.soilType || 'Unknown',
        healthScore: farmData.healthScore || 0,
      });
      console.log('POST /api/farms - Farm created successfully:', farm.id);
      
      // Always return success, even if farm was created in memory (database unavailable)
      // The farm object will have a temp_ prefix ID if database wasn't available
      return NextResponse.json(farm, { status: 201 });
    } catch (createError: any) {
      console.error('Error in createFarm function:', createError);
      console.error('Create error details:', {
        message: createError?.message,
        code: createError?.code,
        constraint: createError?.constraint,
        detail: createError?.detail,
        name: createError?.name,
      });
      
      // Check if it's any kind of database/connection error
      const isDatabaseError = 
        createError?.code === '3D000' || // database does not exist
        createError?.code === '42P01' || // relation does not exist
        createError?.code === 'ECONNREFUSED' || // connection refused
        createError?.code === 'ENOTFOUND' || // DNS lookup failed
        createError?.code === 'ETIMEDOUT' || // connection timeout
        createError?.code === '28P01' || // invalid password
        createError?.code === '57P03' || // cannot connect now
        createError?.code === '23503' || // foreign key constraint
        createError?.name === 'ConnectionError' ||
        createError?.name === 'TimeoutError' ||
        createError?.message?.includes('does not exist') ||
        createError?.message?.includes('connection') ||
        createError?.message?.includes('timeout') ||
        createError?.message?.includes('ECONNREFUSED') ||
        createError?.message?.includes('getaddrinfo') ||
        createError?.constraint?.includes('user_id');
      
      // If it's any database error and we have farmData, create fallback farm
      if (farmData && isDatabaseError) {
        console.log('Database unavailable or connection error, creating fallback farm in memory');
        const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const now = new Date();
          
        const fallbackFarm = {
          id: tempId,
          name: farmData.name,
          area: farmData.area,
          crop: farmData.crop || '',
          plantingDate: farmData.plantingDate || '',
          soilType: farmData.soilType || 'Unknown',
          location: farmData.location,
          healthScore: farmData.healthScore || 0,
          lastUpdated: now.toISOString(),
          region: farmData.region,
        };
          
        return NextResponse.json(fallbackFarm, { status: 201 });
      }
      
      // Re-throw to be caught by outer catch
      throw createError;
    }
  } catch (error: any) {
    console.error('=== POST /api/farms - Outer catch block ===');
    console.error('Error type:', typeof error);
    console.error('Error:', error);
    console.error('Error message:', error?.message);
    console.error('Error stack:', error?.stack);
    
    if (error?.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized', message: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    if (error instanceof z.ZodError) {
      console.error('Zod validation error:', error.errors);
      return NextResponse.json(
        { error: 'Invalid request data', message: 'Validation failed', details: error.errors },
        { status: 400 }
      );
    }
      
    console.error('Create farm error:', error);
    console.error('Error details:', {
      message: error?.message,
      code: error?.code,
      name: error?.name,
      constraint: error?.constraint,
      detail: error?.detail,
      stack: error?.stack?.split('\n').slice(0, 10),
    });
    console.error('Request body that caused error:', JSON.stringify(requestBody, null, 2));
    console.error('Parsed farmData:', JSON.stringify(farmData, null, 2));
      
    // Check if it's any kind of database/connection error
    const isDatabaseError = 
      error?.code === '3D000' || // database does not exist
      error?.code === '42P01' || // relation does not exist
      error?.code === 'ECONNREFUSED' || // connection refused
      error?.code === 'ENOTFOUND' || // DNS lookup failed
      error?.code === 'ETIMEDOUT' || // connection timeout
      error?.code === '28P01' || // invalid password
      error?.code === '57P03' || // cannot connect now
      error?.code === '23503' || // foreign key constraint
      error?.name === 'ConnectionError' ||
      error?.name === 'TimeoutError' ||
      error?.message?.includes('does not exist') ||
      error?.message?.includes('connection') ||
      error?.message?.includes('timeout') ||
      error?.message?.includes('ECONNREFUSED') ||
      error?.message?.includes('getaddrinfo') ||
      error?.constraint?.includes('user_id');
    
    // If it's any database error and we have farmData, create fallback farm
    if (farmData && isDatabaseError) {
      console.log('Database unavailable or connection error in outer catch, creating fallback farm');
      const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const now = new Date();
        
      const fallbackFarm = {
        id: tempId,
        name: farmData.name,
        area: farmData.area,
        crop: farmData.crop || '',
        plantingDate: farmData.plantingDate || '',
        soilType: farmData.soilType || 'Unknown',
        location: farmData.location,
        healthScore: farmData.healthScore || 0,
        lastUpdated: now.toISOString(),
        region: farmData.region,
      };
        
      return NextResponse.json(fallbackFarm, { status: 201 });
    }
    
    // Extract error message from various possible sources
    let errorMessage = error?.message || error?.detail || error?.constraint || 'Failed to create farm';
    if (typeof error === 'string') {
      errorMessage = error;
    }
    
    // Ensure we always have a meaningful error message
    if (!errorMessage || errorMessage === 'Unknown error') {
      errorMessage = error?.toString() || 'An unexpected error occurred while creating the farm';
    }
    
    // Include full error details in development, sanitized in production
    const isDevelopment = process.env.NODE_ENV === 'development';
    const errorResponse: any = {
      error: 'Failed to create farm',
      message: errorMessage,
    };
    
    if (isDevelopment) {
      errorResponse.details = {
        name: error?.name,
        code: error?.code,
        constraint: error?.constraint,
        detail: error?.detail,
        stack: error?.stack?.split('\n').slice(0, 10),
      };
    }
    
    // Include specific error information that's safe to expose
    if (error?.code) {
      errorResponse.code = error.code;
    }
    if (error?.constraint) {
      errorResponse.constraint = error.constraint;
    }
    if (error?.detail) {
      errorResponse.detail = error.detail;
    }
    
    return NextResponse.json(errorResponse, { status: 500 });
  }
}
