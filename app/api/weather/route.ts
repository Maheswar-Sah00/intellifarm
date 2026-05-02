import { NextRequest, NextResponse } from 'next/server';
import { requireClerkAuth } from '@/backend/middleware/clerk';
import { getWeatherDataByFarmId } from '@/backend/db/queries/weather';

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
    
    const weatherData = await getWeatherDataByFarmId(farmId, days);
    return NextResponse.json(weatherData);
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    console.error('Get weather data error:', error);
    return NextResponse.json(
      { error: 'Failed to get weather data' },
      { status: 500 }
    );
  }
}
