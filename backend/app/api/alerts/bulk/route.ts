import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClerkAuth } from '@/middleware/clerk';
import { bulkResolveAlerts } from '@/db/queries/alerts';

const bulkResolveSchema = z.object({
  ids: z.array(z.string().uuid()),
  note: z.string().optional(),
});

export async function POST(request: NextRequest) {
    try {
    await requireClerkAuth();
      const body = await request.json();
      const { ids, note } = bulkResolveSchema.parse(body);
      
      const count = await bulkResolveAlerts(ids, note);
      
      return NextResponse.json({
        success: true,
        resolved: count,
      });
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
      
      console.error('Bulk resolve alerts error:', error);
      return NextResponse.json(
        { error: 'Failed to resolve alerts' },
        { status: 500 }
      );
    }
}
