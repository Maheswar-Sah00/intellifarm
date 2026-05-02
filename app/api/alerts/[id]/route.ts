import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClerkAuth } from '@/backend/middleware/clerk';
import { getAlertById, resolveAlert } from '@/backend/db/queries/alerts';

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
    // If database doesn't exist, return 404 silently
    if (error?.code === '3D000' || error?.code === '42P01' || error?.message?.includes('does not exist')) {
      return NextResponse.json(
        { error: 'Alert not found' },
        { status: 404 }
      );
    }
    
    // Only log unexpected errors (not database connection errors)
    if (error?.code !== '3D000' && error?.code !== '42P01' && !error?.message?.includes('does not exist')) {
      console.error('Get alert error:', error);
    }
    return NextResponse.json(
      { error: 'Alert not found' },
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
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }
    
    if (error instanceof Error && error.message === 'Alert not found') {
      return NextResponse.json(
        { error: 'Alert not found' },
        { status: 404 }
      );
    }
    
    // If database doesn't exist, return 404 silently
    if (error?.code === '3D000' || error?.code === '42P01' || error?.message?.includes('does not exist')) {
      return NextResponse.json(
        { error: 'Alert not found' },
        { status: 404 }
      );
    }
    
    // Only log unexpected errors (not database connection errors)
    if (error?.code !== '3D000' && error?.code !== '42P01' && !error?.message?.includes('does not exist')) {
      console.error('Resolve alert error:', error);
    }
    return NextResponse.json(
      { error: 'Alert not found' },
      { status: 404 }
    );
  }
}
