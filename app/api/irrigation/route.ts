import { NextRequest, NextResponse } from 'next/server';
import { requireClerkAuth } from '@/backend/middleware/clerk';
import { getIrrigationData, getIrrigationStats } from '@/backend/db/queries/irrigation';

export async function GET(request: NextRequest) {
  try {
    await requireClerkAuth();
    const { searchParams } = new URL(request.url);
    const stats = searchParams.get('stats');
    const farmId = searchParams.get('farmId');
    
    if (stats === 'true') {
      const irrigationStats = await getIrrigationStats();
      return NextResponse.json(irrigationStats);
    }
    
    const irrigationData = await getIrrigationData(farmId || undefined);
    return NextResponse.json(irrigationData);
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    console.error('Get irrigation data error:', error);
    return NextResponse.json(
      { error: 'Failed to get irrigation data' },
      { status: 500 }
    );
  }
}
