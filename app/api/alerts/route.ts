import { NextRequest, NextResponse } from 'next/server';
import { requireClerkAuth } from '@/backend/middleware/clerk';
import { getAlerts } from '@/backend/db/queries/alerts';

export async function GET(request: NextRequest) {
  try {
    await requireClerkAuth();
    const { searchParams } = new URL(request.url);
    const farmId = searchParams.get('farmId') || undefined;
    
    try {
      const alerts = await getAlerts(farmId || undefined);
      return NextResponse.json(alerts);
    } catch (dbError: any) {
      // If database doesn't exist, return empty array (alerts can be generated client-side)
      if (dbError?.code === '3D000' || dbError?.code === '42P01' || dbError?.message?.includes('does not exist')) {
        // Silently return empty array - database unavailable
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
      console.error('Get alerts error:', error);
    }
    // Return empty array instead of error to allow client-side fallback
    return NextResponse.json([]);
  }
}
