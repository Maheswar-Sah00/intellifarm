import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClerkAuth } from '@/middleware/clerk';
import { getAlertById, resolveAlert } from '@/db/queries/alerts';

const resolveSchema = z.object({
  note: z.string().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
    try {
    await requireClerkAuth();
      const alert = await getAlertById(params.id);
      
      if (!alert) {
        return NextResponse.json(
          { error: 'Alert not found' },
          { status: 404 }
        );
      }
      
      return NextResponse.json(alert);
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
      console.error('Get alert error:', error);
      return NextResponse.json(
        { error: 'Failed to get alert' },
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
      const { note } = resolveSchema.parse(body);
      
      const alert = await resolveAlert(params.id, note);
      
      return NextResponse.json(alert);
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
      
      if (error instanceof Error && error.message === 'Alert not found') {
        return NextResponse.json(
          { error: 'Alert not found' },
          { status: 404 }
        );
      }
      
      console.error('Resolve alert error:', error);
      return NextResponse.json(
        { error: 'Failed to resolve alert' },
        { status: 500 }
      );
    }
}
