import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClerkAuth } from '@/middleware/clerk';
import { getScheduledActionById, updateScheduledAction, deleteScheduledAction } from '@/db/queries/scheduled-actions';

const updateScheduledActionSchema = z.object({
  type: z.enum(['irrigation', 'inspection', 'fertilizer', 'pesticide']).optional(),
  method: z.enum(['manual', 'drip', 'sprinkler']).optional(),
  scheduledDate: z.string().optional(),
  scheduledTime: z.string().optional(),
  reminderEnabled: z.boolean().optional(),
  smsEnabled: z.boolean().optional(),
  status: z.enum(['scheduled', 'completed', 'cancelled']).optional(),
}).partial();

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
    try {
    await requireClerkAuth();
      const action = await getScheduledActionById(params.id);
      
      if (!action) {
        return NextResponse.json(
          { error: 'Scheduled action not found' },
          { status: 404 }
        );
      }
      
      return NextResponse.json(action);
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
      console.error('Get scheduled action error:', error);
      return NextResponse.json(
        { error: 'Failed to get scheduled action' },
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
      const updates = updateScheduledActionSchema.parse(body);
      
      const action = await updateScheduledAction(params.id, updates);
      
      return NextResponse.json(action);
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
      
      console.error('Update scheduled action error:', error);
      return NextResponse.json(
        { error: 'Failed to update scheduled action' },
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
      const deleted = await deleteScheduledAction(params.id);
      
      if (!deleted) {
        return NextResponse.json(
          { error: 'Scheduled action not found' },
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
      console.error('Delete scheduled action error:', error);
      return NextResponse.json(
        { error: 'Failed to delete scheduled action' },
        { status: 500 }
      );
    }
}
