import { NextRequest, NextResponse } from 'next/server';
import { requireClerkAuth } from '@/middleware/clerk';
import { getIrrigationData, getIrrigationStats } from '@/db/queries/irrigation';

export async function GET(request: NextRequest) {
  try {
    await requireClerkAuth();
    const { searchParams } = new URL(request.url);
    const stats = searchParams.get('stats');
    const farmId = searchParams.get('farmId');
    
    try {
      if (stats === 'true') {
        const irrigationStats = await getIrrigationStats();
        return NextResponse.json(irrigationStats);
      }
      
      const irrigationData = await getIrrigationData(farmId || undefined);
      return NextResponse.json(irrigationData);
    } catch (dbError: any) {
      // If database doesn't exist, return empty array/object
      if (dbError?.code === '3D000' || dbError?.code === '42P01' || dbError?.message?.includes('does not exist')) {
        return NextResponse.json(stats === 'true' ? {} : []);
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
      console.error('Get irrigation data error:', error);
    }
    // Return empty array/object instead of error
    return NextResponse.json({});
  }
}
