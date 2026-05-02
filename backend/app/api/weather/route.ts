import { NextRequest, NextResponse } from 'next/server';
import { requireClerkAuth } from '@/middleware/clerk';
import { getWeatherDataByFarmId } from '@/db/queries/weather';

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
    
    try {
      const weatherData = await getWeatherDataByFarmId(farmId, days);
      return NextResponse.json(weatherData);
    } catch (dbError: any) {
      // If database doesn't exist, return empty array
      if (dbError?.code === '3D000' || dbError?.code === '42P01' || dbError?.message?.includes('does not exist')) {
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
      console.error('Get weather data error:', error);
    }
    // Return empty array instead of error
    return NextResponse.json([]);
  }
}
