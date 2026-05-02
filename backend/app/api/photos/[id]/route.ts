import { NextRequest, NextResponse } from 'next/server';
import { requireClerkAuth } from '@/middleware/clerk';
import { getMLResultById } from '@/db/queries/photos';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
    try {
    await requireClerkAuth();
      const mlResult = await getMLResultById(params.id);
      
      if (!mlResult) {
        return NextResponse.json(
          { error: 'ML result not found' },
          { status: 404 }
        );
      }
      
      return NextResponse.json(mlResult);
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
      console.error('Get ML result error:', error);
      return NextResponse.json(
        { error: 'Failed to get ML result' },
        { status: 500 }
      );
    }
}
