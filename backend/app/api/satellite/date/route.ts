import { NextRequest, NextResponse } from 'next/server';
import { getSatelliteDataByDate, createSatelliteData } from '@/db/queries/satellite';
import { EarthEngineService } from '@/services/earth-engine-service';

/**
 * Get satellite data for a specific date
 * First checks database, then fetches from Google Earth Engine if not found
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const lat = parseFloat(searchParams.get('lat') || '0');
    const lng = parseFloat(searchParams.get('lng') || '0');
    const dateParam = searchParams.get('date');
    const polygonParam = searchParams.get('polygon');
    
    if (!lat || !lng) {
      return NextResponse.json(
        { error: 'Latitude and longitude are required' },
        { status: 400 }
      );
    }
    
    if (!dateParam) {
      return NextResponse.json(
        { error: 'Date parameter is required (YYYY-MM-DD format)' },
        { status: 400 }
      );
    }
    
    // Validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(dateParam)) {
      return NextResponse.json(
        { error: 'Invalid date format. Use YYYY-MM-DD' },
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
    
    // First, try to get from database
    let satelliteData = await getSatelliteDataByDate(lat, lng, dateParam);
    
    // If not in database, fetch from Google Earth Engine
    if (!satelliteData) {
      try {
        const earthEngineService = new EarthEngineService();
        const date = new Date(dateParam);
        
        // Get NDVI data for this date
        const startDate = new Date(date);
        startDate.setHours(0, 0, 0, 0);
        const endDate = new Date(date);
        endDate.setHours(23, 59, 59, 999);
        
        const ndviResult = await earthEngineService.getNDVI(lat, lng, polygon, startDate, endDate);
        const dayData = ndviResult.historicalData.find(d => d.date === dateParam);
        
        if (dayData) {
          // Get imagery for this date
          const imagery = await earthEngineService.getSatelliteImageryForDate(lat, lng, date, polygon);
          
          // Store in database
          const stored = await createSatelliteData({
            locationLat: lat,
            locationLng: lng,
            date: dateParam,
            ndvi: dayData.ndvi,
            moisture: dayData.moisture,
            greenness: dayData.greenness,
            imageryUrl: imagery.imageryUrl,
            tileInfo: imagery.tileInfo,
          });
          
          satelliteData = {
            date: dateParam,
            ndvi: dayData.ndvi,
            moisture: dayData.moisture,
            greenness: dayData.greenness,
            imageryUrl: imagery.imageryUrl,
            tileInfo: imagery.tileInfo,
          };
        } else {
          return NextResponse.json(
            { error: 'No satellite data available for this date' },
            { status: 404 }
          );
        }
      } catch (error: any) {
        console.error('Error fetching from Google Earth Engine:', error);
        return NextResponse.json(
          { error: `Failed to fetch satellite data: ${error.message || 'Unknown error'}` },
          { status: 500 }
        );
      }
    }
    
    return NextResponse.json(satelliteData);
  } catch (error) {
    console.error('Get satellite data by date error:', error);
    return NextResponse.json(
      { error: 'Failed to get satellite data' },
      { status: 500 }
    );
  }
}

