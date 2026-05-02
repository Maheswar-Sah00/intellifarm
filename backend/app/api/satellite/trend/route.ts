import { NextRequest, NextResponse } from 'next/server';
import { createSatelliteData, getNDVITrendByLocation } from '@/db/queries/satellite';
import { EarthEngineService } from '@/services/earth-engine-service';


/**
 * Fetches real-time satellite data (NDVI, moisture, greenness) for a location or polygon
 * using Google Earth Engine
 * 
 * Google Earth Engine provides:
 * - Access to Sentinel-2, Landsat, MODIS and other satellite collections
 * - Extensive historical data archives
 * - High-quality NDVI calculations
 * - Better data reliability and coverage
 */
async function fetchRealTimeSatelliteData(
  lat: number, 
  lng: number, 
  polygon?: [number, number][],
  days: number = 30
): Promise<any> {
  try {
    // Initialize Earth Engine service
    const earthEngineService = new EarthEngineService();
    
    // Fetch NDVI data for the specified number of days
    // This will automatically fall back to mock data if Earth Engine is not configured
    const ndviResult = await earthEngineService.getHistoricalNDVI(lat, lng, polygon, days);
    
    // Store ALL days of data in database (non-blocking, in parallel)
    const storePromises = ndviResult.historicalData.map(async (dayData) => {
      try {
        await createSatelliteData({
          locationLat: lat,
          locationLng: lng,
          date: dayData.date,
          ndvi: dayData.ndvi,
          moisture: dayData.moisture,
          greenness: dayData.greenness,
          imageryUrl: dayData.imageryUrl,
          tileInfo: dayData.tileInfo,
        });
      } catch (error) {
        // Ignore duplicate errors - this is non-critical
        console.debug(`Skipping duplicate data for ${dayData.date}`);
      }
    });
    
    // Store all data in parallel (don't wait for completion)
    Promise.allSettled(storePromises).catch(() => {
      // Ignore storage errors - data fetching is more important
    });
    
    // Try to get additional historical data from database for trend calculation
    let dbHistoricalData;
    try {
      dbHistoricalData = await getNDVITrendByLocation(lat, lng);
    } catch (dbError) {
      // Database errors are non-critical - we have Earth Engine/mock data
      console.debug('Database query error (non-critical):', dbError);
      dbHistoricalData = null;
    }
    
    // Merge GEE data with database data if available
    // Use GEE data as primary, supplement with database if needed
    const allHistoricalData = ndviResult.historicalData.length > 0 
      ? ndviResult.historicalData 
      : (dbHistoricalData?.historicalData || []);
    
    // Determine data source
    const dataSource = process.env.GOOGLE_EARTH_ENGINE_SERVICE_ACCOUNT_KEY && process.env.GOOGLE_CLOUD_PROJECT_ID
      ? 'Google Earth Engine' as const
      : 'Mock Data' as const;
    
    // Calculate final trend and health score
    return {
      current: ndviResult.current,
      average: ndviResult.average,
      trend: ndviResult.trend,
      healthScore: ndviResult.healthScore,
      historicalData: allHistoricalData,
      dataSource,
    };
  } catch (error: any) {
    console.error('Error fetching satellite data:', error);
    
    // Try to get data from database as fallback
    try {
      const dbData = await getNDVITrendByLocation(lat, lng);
      if (dbData.historicalData.length > 0) {
        return {
          current: dbData.current,
          average: dbData.average,
          trend: dbData.trend,
          healthScore: dbData.healthScore,
          historicalData: dbData.historicalData,
          dataSource: 'Database Cache' as const,
        };
      }
    } catch (dbError) {
      console.error('Database query error:', dbError);
    }
    
    // If all else fails, return a basic response with mock data
    // This ensures the API always returns data, even if everything fails
    console.warn('All satellite data sources failed, using emergency fallback');
    const earthEngineService = new EarthEngineService();
    const fallbackData = await earthEngineService.getHistoricalNDVI(lat, lng, polygon, days);
    
    return {
      current: fallbackData.current,
      average: fallbackData.average,
      trend: fallbackData.trend,
      healthScore: fallbackData.healthScore,
      historicalData: fallbackData.historicalData,
      dataSource: 'Fallback Mock Data' as const,
    };
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const lat = parseFloat(searchParams.get('lat') || '0');
    const lng = parseFloat(searchParams.get('lng') || '0');
    const polygonParam = searchParams.get('polygon');
    const daysParam = searchParams.get('days');
    const days = daysParam ? parseInt(daysParam, 10) : 30;
    
    if (!lat || !lng) {
      return NextResponse.json(
        { error: 'Latitude and longitude are required' },
        { status: 400 }
      );
    }
    
    // Parse polygon if provided
    let polygon: [number, number][] | undefined;
    if (polygonParam) {
      try {
        polygon = JSON.parse(polygonParam);
      } catch {
        // Invalid polygon format, ignore
      }
    }
    
    // Fetch real-time satellite data for specified number of days
    // If polygon is provided, use it for more accurate area-based analysis
    const trend = await fetchRealTimeSatelliteData(lat, lng, polygon, days);
    return NextResponse.json(trend);
  } catch (error: any) {
    console.error('Get NDVI trend error:', error);
    // Even if everything fails, try to return basic data
    try {
      const { searchParams } = new URL(request.url);
      const lat = parseFloat(searchParams.get('lat') || '0');
      const lng = parseFloat(searchParams.get('lng') || '0');
      const daysParam = searchParams.get('days');
      const days = daysParam ? parseInt(daysParam, 10) : 30;
      
      const earthEngineService = new EarthEngineService();
      const fallbackData = await earthEngineService.getHistoricalNDVI(lat, lng, undefined, days);
      
      return NextResponse.json({
        current: fallbackData.current,
        average: fallbackData.average,
        trend: fallbackData.trend,
        healthScore: fallbackData.healthScore,
        historicalData: fallbackData.historicalData,
        dataSource: 'Emergency Fallback' as const,
      });
    } catch (fallbackError) {
      return NextResponse.json(
        { 
          error: 'Failed to get NDVI trend',
          message: error.message || 'Unknown error',
          details: 'All data sources failed. Please check Google Earth Engine configuration or database connection.'
        },
        { status: 500 }
      );
    }
  }
}
