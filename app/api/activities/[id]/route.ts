import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClerkAuth } from '@/backend/middleware/clerk';
import { getActivityById, updateActivity, deleteActivity } from '@/backend/db/queries/activities';

const updateActivitySchema = z.object({
  type: z.enum(['irrigation', 'fertilizer', 'pesticide', 'inspection', 'other']).optional(),
  amount: z.number().optional(),
  unit: z.string().optional(),
  notes: z.string().optional(),
  photoUrl: z.string().optional(),
  date: z.string().optional(),
}).partial();

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requireClerkAuth();
    const activity = await getActivityById(params.id);
    
    if (!activity) {
      return NextResponse.json(
        { error: 'Activity not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(activity);
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    // If database doesn't exist, return 404 silently
    if (error?.code === '3D000' || error?.code === '42P01' || error?.message?.includes('does not exist')) {
      return NextResponse.json(
        { error: 'Activity not found' },
        { status: 404 }
      );
    }
    
    // Only log unexpected errors (not database connection errors)
    if (error?.code !== '3D000' && error?.code !== '42P01' && !error?.message?.includes('does not exist')) {
      console.error('Get activity error:', error);
    }
    return NextResponse.json(
      { error: 'Activity not found' },
      { status: 404 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requireClerkAuth();
    const body = await request.json();
    const updates = updateActivitySchema.parse(body);
    
    const activity = await updateActivity(params.id, updates);
    
    return NextResponse.json(activity);
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }
    
    // If database doesn't exist, return 404 silently
    if (error?.code === '3D000' || error?.code === '42P01' || error?.message?.includes('does not exist')) {
      return NextResponse.json(
        { error: 'Activity not found' },
        { status: 404 }
      );
    }
    
    // Only log unexpected errors (not database connection errors)
    if (error?.code !== '3D000' && error?.code !== '42P01' && !error?.message?.includes('does not exist')) {
      console.error('Update activity error:', error);
    }
    return NextResponse.json(
      { error: 'Activity not found' },
      { status: 404 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requireClerkAuth();
    const deleted = await deleteActivity(params.id);
    
    if (!deleted) {
      return NextResponse.json(
        { error: 'Activity not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    // If database doesn't exist, return 404 silently
    if (error?.code === '3D000' || error?.code === '42P01' || error?.message?.includes('does not exist')) {
      return NextResponse.json(
        { error: 'Activity not found' },
        { status: 404 }
      );
    }
    
    // Only log unexpected errors (not database connection errors)
    if (error?.code !== '3D000' && error?.code !== '42P01' && !error?.message?.includes('does not exist')) {
      console.error('Delete activity error:', error);
    }
    return NextResponse.json(
      { error: 'Activity not found' },
      { status: 404 }
    );
  }
}
