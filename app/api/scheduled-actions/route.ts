import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClerkAuth } from '@/backend/middleware/clerk';
import { getScheduledActionsByFarmId, createScheduledAction } from '@/backend/db/queries/scheduled-actions';

const createScheduledActionSchema = z.object({
  farmId: z.string().uuid(),
  type: z.enum(['irrigation', 'inspection', 'fertilizer', 'pesticide']),
  method: z.enum(['manual', 'drip', 'sprinkler']).optional(),
  scheduledDate: z.string(),
  scheduledTime: z.string(),
  reminderEnabled: z.boolean().optional(),
  smsEnabled: z.boolean().optional(),
  status: z.enum(['scheduled', 'completed', 'cancelled']).optional(),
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
    
    const actions = await getScheduledActionsByFarmId(farmId);
    return NextResponse.json(actions);
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    console.error('Get scheduled actions error:', error);
    return NextResponse.json(
      { error: 'Failed to get scheduled actions' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireClerkAuth();
    const body = await request.json();
    const actionData = createScheduledActionSchema.parse(body);
    
    const action = await createScheduledAction({
      ...actionData,
      reminderEnabled: actionData.reminderEnabled ?? false,
      smsEnabled: actionData.smsEnabled ?? false,
      status: actionData.status || 'scheduled',
    });
    
    return NextResponse.json(action, { status: 201 });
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
    
    console.error('Create scheduled action error:', error);
    return NextResponse.json(
      { error: 'Failed to create scheduled action' },
      { status: 500 }
    );
  }
}
