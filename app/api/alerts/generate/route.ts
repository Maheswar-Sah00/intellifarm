import { NextRequest, NextResponse } from 'next/server';
import { requireClerkAuth } from '@/backend/middleware/clerk';
import { generateAlertsForFarm, generateAlertsForAllFarms } from '@/backend/services/alert-generator';
import { getFarmById as getFarm } from '@/backend/db/queries/farms';
import { getWeatherDataByLocation } from '@/backend/db/queries/weather';
import { getNDVITrendByLocation } from '@/backend/db/queries/satellite';
import type { Farm, WeatherForecast, NDVITrend, FarmAnalysis } from '@/types';

/**
 * Generate alerts for a specific farm or all farms
 * 
 * GET /api/alerts/generate?farmId=xxx - Generate for specific farm
 * GET /api/alerts/generate - Generate for all farms
 */
export async function GET(request: NextRequest) {
  try {
    await requireClerkAuth();
    const { searchParams } = new URL(request.url);
    const farmId = searchParams.get('farmId');

    try {
      if (farmId) {
        // Generate alerts for specific farm
        const farm = await getFarm(farmId);
        if (!farm) {
          return NextResponse.json(
            { error: 'Farm not found' },
            { status: 404 }
          );
        }

      // Fetch real-time data for the farm
      // Note: In production, you would call actual APIs here
      // For now, we'll use the database queries which may have cached data
      
      const lat = farm.location.lat;
      const lng = farm.location.lng;
      
      // Fetch latest data (these would be real-time API calls in production)
      // Note: In production, you would call actual weather/satellite APIs here
      // For now, we use database queries which may have cached data
      const [weatherData, ndviTrend] = await Promise.all([
        getWeatherDataByLocation(lat, lng, 7).catch(() => [] as WeatherForecast[]),
        getNDVITrendByLocation(lat, lng).catch(() => undefined),
      ]);
      
      // Generate farm analysis (you would call your analysis service here)
      // For now, we'll create a basic analysis
      const farmAnalysis: FarmAnalysis | undefined = undefined; // Would be generated from analysis service

      const alerts = await generateAlertsForFarm({
        farm,
        weatherData: weatherData.length > 0 ? weatherData : undefined,
        ndviTrend,
        farmAnalysis,
      });

      return NextResponse.json({
        success: true,
        farmId,
        alertsGenerated: alerts.length,
        alerts,
      });
    } else {
      // Generate alerts for all farms
      const results = await generateAlertsForAllFarms();
      const totalAlerts = results.reduce((sum, r) => sum + r.alertsGenerated, 0);

      return NextResponse.json({
        success: true,
        farmsChecked: results.length,
        totalAlertsGenerated: totalAlerts,
        results,
      });
      }
    } catch (dbError: any) {
      // If database doesn't exist, return empty results
      if (dbError?.code === '3D000' || dbError?.code === '42P01' || dbError?.message?.includes('does not exist')) {
        return NextResponse.json({
          success: true,
          farmsChecked: 0,
          totalAlertsGenerated: 0,
          results: [],
          message: 'Database not available',
        });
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
    console.error('Generate alerts error:', error);
    return NextResponse.json(
      { error: 'Failed to generate alerts', details: error.message },
      { status: 500 }
    );
  }
}

/**
 * POST endpoint to trigger alert generation with real-time data
 * This allows passing fresh API data directly
 */
export async function POST(request: NextRequest) {
  try {
    await requireClerkAuth();
    const body = await request.json();
    const { farmId, weatherData, ndviTrend, farmAnalysis } = body;

    if (!farmId) {
      return NextResponse.json(
        { error: 'farmId is required' },
        { status: 400 }
      );
    }

    try {
      const farm = await getFarm(farmId);
      if (!farm) {
        return NextResponse.json(
          { error: 'Farm not found' },
          { status: 404 }
        );
      }

    const alerts = await generateAlertsForFarm({
      farm,
      weatherData,
      ndviTrend,
      farmAnalysis,
    });

      return NextResponse.json({
        success: true,
        farmId,
        alertsGenerated: alerts.length,
        alerts,
      });
    } catch (dbError: any) {
      // If database doesn't exist, return empty results
      if (dbError?.code === '3D000' || dbError?.code === '42P01' || dbError?.message?.includes('does not exist')) {
        return NextResponse.json({
          success: true,
          farmId,
          alertsGenerated: 0,
          alerts: [],
          message: 'Database not available',
        });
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
    console.error('Generate alerts error:', error);
    return NextResponse.json(
      { error: 'Failed to generate alerts', details: error.message },
      { status: 500 }
    );
  }
}
