import { NextRequest, NextResponse } from 'next/server';
import { createWeatherData } from '@/backend/db/queries/weather';

/**
 * Fetches real-time weather forecast for a location
 * 
 * API Options:
 * 1. OpenWeatherMap (Recommended): https://openweathermap.org/api
 *    - Free: 1,000 calls/day
 *    - Endpoint: https://api.openweathermap.org/data/2.5/forecast
 * 
 * 2. WeatherAPI.com (Alternative): https://www.weatherapi.com/
 *    - Free: 1M calls/month
 *    - Endpoint: https://api.weatherapi.com/v1/forecast.json
 */
export async function fetchRealTimeWeather(lat: number, lng: number, days: number = 7): Promise<any[]> {
  const apiKey = process.env.OPENWEATHERMAP_API_KEY;
  const weatherApiKey = process.env.WEATHERAPI_KEY;
  
  // Option 1: OpenWeatherMap (if API key is set)
  if (apiKey) {
    try {
      // OpenWeatherMap provides 5-day/3-hour forecast
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lng}&appid=${apiKey}&units=metric&cnt=${Math.min(days * 8, 40)}`
      );
      
      if (!response.ok) {
        throw new Error(`OpenWeatherMap API error: ${response.status}`);
      }
      
      const data = await response.json();
      const forecasts: any[] = [];
      const processedDates = new Set<string>();
      
      // Group by date and calculate daily averages
      const dailyData: { [date: string]: any[] } = {};
      
      data.list.forEach((item: any) => {
        const date = new Date(item.dt * 1000).toISOString().split('T')[0];
        if (!dailyData[date]) {
          dailyData[date] = [];
        }
        dailyData[date].push(item);
      });
      
      // Create daily forecasts
      for (const date of Object.keys(dailyData).sort().slice(0, days)) {
        const dayItems = dailyData[date];
        const avgTemp = dayItems.reduce((sum, item) => sum + item.main.temp, 0) / dayItems.length;
        const totalRain = dayItems.reduce((sum, item) => sum + (item.rain?.['3h'] || 0), 0);
        const avgHumidity = dayItems.reduce((sum, item) => sum + item.main.humidity, 0) / dayItems.length;
        const avgWindSpeed = dayItems.reduce((sum, item) => sum + (item.wind?.speed || 0), 0) / dayItems.length;
        
        const forecast = {
          date,
          temperature: Math.round(avgTemp * 10) / 10,
          rainfall: Math.round(totalRain * 10) / 10,
          humidity: Math.round(avgHumidity * 10) / 10,
          windSpeed: Math.round(avgWindSpeed * 10) / 10,
          heatwaveRisk: avgTemp > 35 && totalRain < 2,
          et0: Math.max(0, (avgTemp * 0.1) + (totalRain * 0.05) - 2),
          isCurrent: date === new Date().toISOString().split('T')[0],
          dataSource: 'OpenWeatherMap' as const,
        };
        
        // Store in database (silently fail if database unavailable)
        try {
          await createWeatherData({
            locationLat: lat,
            locationLng: lng,
            date: forecast.date,
            temperature: forecast.temperature,
            rainfall: forecast.rainfall,
            humidity: forecast.humidity,
            windSpeed: forecast.windSpeed,
          });
        } catch (dbError: any) {
          // Silently ignore database errors
          if (dbError?.code !== '3D000') {
            console.warn('Failed to store weather data (non-critical):', dbError?.message || dbError);
          }
        }
        
        forecasts.push(forecast);
      }
      
      return forecasts;
    } catch (error) {
      console.error('OpenWeatherMap API error:', error);
      // Fall through to alternative API or mock data
    }
  }
  
  // Option 2: WeatherAPI.com (if API key is set)
  if (weatherApiKey) {
    try {
      const response = await fetch(
        `https://api.weatherapi.com/v1/forecast.json?key=${weatherApiKey}&q=${lat},${lng}&days=${days}&aqi=no&alerts=no`
      );
      
      if (!response.ok) {
        throw new Error(`WeatherAPI error: ${response.status}`);
      }
      
      const data = await response.json();
      const forecasts: any[] = [];
      
      for (const day of data.forecast.forecastday) {
        const forecast = {
          date: day.date,
          temperature: day.day.avgtemp_c,
          rainfall: day.day.totalprecip_mm || 0,
          humidity: day.day.avghumidity,
          windSpeed: (day.day.maxwind_kph || 0) / 3.6, // Convert km/h to m/s
          heatwaveRisk: day.day.avgtemp_c > 35 && (day.day.totalprecip_mm || 0) < 2,
          et0: Math.max(0, (day.day.avgtemp_c * 0.1) + ((day.day.totalprecip_mm || 0) * 0.05) - 2),
          isCurrent: day.date === new Date().toISOString().split('T')[0],
          dataSource: 'WeatherAPI.com' as const,
        };
        
        // Store in database (silently fail if database unavailable)
        try {
          await createWeatherData({
            locationLat: lat,
            locationLng: lng,
            date: forecast.date,
            temperature: forecast.temperature,
            rainfall: forecast.rainfall,
            humidity: forecast.humidity,
            windSpeed: forecast.windSpeed,
          });
        } catch (dbError: any) {
          // Silently ignore database errors
          if (dbError?.code !== '3D000') {
            console.warn('Failed to store weather data (non-critical):', dbError?.message || dbError);
          }
        }
        
        forecasts.push(forecast);
      }
      
      return forecasts;
    } catch (error) {
      console.error('WeatherAPI error:', error);
      // Fall through to mock data
    }
  }
  
  // No API keys configured - return error instead of mock data
  // This ensures only real-time data is used in production
  throw new Error('No weather API keys configured. Please add OPENWEATHERMAP_API_KEY or WEATHERAPI_KEY to .env.local for real-time weather forecast data.');
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const lat = parseFloat(searchParams.get('lat') || '0');
    const lng = parseFloat(searchParams.get('lng') || '0');
    const days = parseInt(searchParams.get('days') || '7');
    
    if (!lat || !lng) {
      return NextResponse.json(
        { error: 'Latitude and longitude are required' },
        { status: 400 }
      );
    }
    
    // Fetch real-time weather data
    const forecast = await fetchRealTimeWeather(lat, lng, days);
    return NextResponse.json(forecast);
  } catch (error) {
    console.error('Get weather forecast error:', error);
    return NextResponse.json(
      { error: 'Failed to get weather forecast' },
      { status: 500 }
    );
  }
}
