import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClerkAuth } from '@/middleware/clerk';
import { getActivityById, updateActivity, deleteActivity } from '@/db/queries/activities';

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
      console.error('Get activity error:', error);
      return NextResponse.json(
        { error: 'Failed to get activity' },
        { status: 500 }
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
          { error: 'Invalid request data', details: error.issues },
          { status: 400 }
        );
      }
      
      console.error('Update activity error:', error);
      return NextResponse.json(
        { error: 'Failed to update activity' },
        { status: 500 }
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
      console.error('Delete activity error:', error);
      return NextResponse.json(
        { error: 'Failed to delete activity' },
        { status: 500 }
      );
    }
}
