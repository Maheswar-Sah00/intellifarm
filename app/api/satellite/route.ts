import { NextRequest, NextResponse } from 'next/server';
import { requireClerkAuth } from '@/backend/middleware/clerk';
import { getSatelliteDataByFarmId, getSatelliteDataByLocation } from '@/backend/db/queries/satellite';

export async function GET(request: NextRequest) {
  try {
    await requireClerkAuth();
    const { searchParams } = new URL(request.url);
    const farmId = searchParams.get('farmId');
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');
    const days = parseInt(searchParams.get('days') || '90');
    
    let satelliteData;
    
    if (farmId) {
      // Get by farm ID
      satelliteData = await getSatelliteDataByFarmId(farmId, days);
    } else if (lat && lng) {
      // Get by location
      satelliteData = await getSatelliteDataByLocation(parseFloat(lat), parseFloat(lng), days);
    } else {
      return NextResponse.json(
        { error: 'Either farmId or lat/lng is required' },
        { status: 400 }
      );
    }
    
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
