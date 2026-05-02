import { NextRequest, NextResponse } from 'next/server';
import { requireClerkAuth } from '@/middleware/clerk';
import { getSatelliteDataByFarmId } from '@/db/queries/satellite';

export async function GET(request: NextRequest) {
    try {
    await requireClerkAuth();
    const { searchParams } = new URL(request.url);
      const farmId = searchParams.get('farmId');
      const days = parseInt(searchParams.get('days') || '30');
      
      if (!farmId) {
        return NextResponse.json(
          { error: 'Farm ID is required' },
          { status: 400 }
        );
      }
      
      const satelliteData = await getSatelliteDataByFarmId(farmId, days);
      return NextResponse.json(satelliteData);
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
      console.error('Get satellite data error:', error);
      return NextResponse.json(
        { error: 'Failed to get satellite data' },
        { status: 500 }
      );
    }
}
