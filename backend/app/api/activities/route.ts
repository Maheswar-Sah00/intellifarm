import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClerkAuth } from '@/middleware/clerk';
import { getActivitiesByFarmId, createActivity } from '@/db/queries/activities';

const createActivitySchema = z.object({
  farmId: z.string().uuid(),
  type: z.enum(['irrigation', 'fertilizer', 'pesticide', 'inspection', 'other']),
  amount: z.number().optional(),
  unit: z.string().optional(),
  notes: z.string().optional(),
  photoUrl: z.string().optional(),
  date: z.string(),
});

export async function GET(request: NextRequest) {
  try {
    await requireClerkAuth();
    const { searchParams } = new URL(request.url);
    const farmId = searchParams.get('farmId');
    
    if (!farmId) {
      return NextResponse.json(
        { error: 'Farm ID is required' },
        { status: 400 }
      );
    }
    
    try {
      const activities = await getActivitiesByFarmId(farmId);
      return NextResponse.json(activities);
    } catch (dbError: any) {
      // If database doesn't exist, return empty array
      if (dbError?.code === '3D000' || dbError?.code === '42P01' || dbError?.message?.includes('does not exist')) {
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
      console.error('Get activities error:', error);
    }
    // Return empty array instead of error to allow client-side fallback
    return NextResponse.json([]);
  }
}

export async function POST(request: NextRequest) {
    try {
    await requireClerkAuth();
      const body = await request.json();
      const activityData = createActivitySchema.parse(body);
      
      const activity = await createActivity(activityData);
      
      return NextResponse.json(activity, { status: 201 });
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: 'Invalid request data', details: error.issues },
          { status: 400 }
        );
      }
      
      console.error('Create activity error:', error);
      return NextResponse.json(
        { error: 'Failed to create activity' },
        { status: 500 }
      );
    }
}
