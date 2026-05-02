import { NextRequest, NextResponse } from 'next/server';
import { createWeatherData } from '@/backend/db/queries/weather';

/**
 * Fetches real-time current weather conditions for a location
 * 
 * API Options:
 * 1. OpenWeatherMap (Recommended): https://openweathermap.org/api
 *    - Free: 1,000 calls/day
 *    - Endpoint: https://api.openweathermap.org/data/2.5/weather
 * 
 * 2. WeatherAPI.com (Alternative): https://www.weatherapi.com/
 *    - Free: 1M calls/month
 *    - Endpoint: https://api.weatherapi.com/v1/current.json
 */
export async function fetchCurrentWeather(lat: number, lng: number): Promise<any> {
  const apiKey = process.env.OPENWEATHERMAP_API_KEY;
  const weatherApiKey = process.env.WEATHERAPI_KEY;
  
  // Option 1: OpenWeatherMap (if API key is set)
  if (apiKey) {
    try {
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lng}&appid=${apiKey}&units=metric`
      );
      
      if (!response.ok) {
        throw new Error(`OpenWeatherMap API error: ${response.status}`);
      }
      
      const data = await response.json();
      const today = new Date();
      
      const currentWeather = {
        date: today.toISOString().split('T')[0],
        temperature: data.main.temp,
        rainfall: (data.rain?.['1h'] || 0) + (data.rain?.['3h'] || 0), // mm
        humidity: data.main.humidity,
        windSpeed: data.wind?.speed || 0, // m/s
        heatwaveRisk: data.main.temp > 35 && (data.rain?.['1h'] || 0) < 2,
        et0: Math.max(0, (data.main.temp * 0.1) - 2), // Simplified ET0 calculation
        isCurrent: true,
        dataSource: 'OpenWeatherMap' as const,
      };
      
      // Store in database
      await createWeatherData({
        locationLat: lat,
        locationLng: lng,
        date: currentWeather.date,
        temperature: currentWeather.temperature,
        rainfall: currentWeather.rainfall,
        humidity: currentWeather.humidity,
        windSpeed: currentWeather.windSpeed,
      }).catch(() => {
        // Ignore duplicate errors
      });
      
      return currentWeather;
    } catch (error) {
      console.error('OpenWeatherMap API error:', error);
      // Fall through to mock data or alternative API
    }
  }
  
  // Option 2: WeatherAPI.com (if API key is set)
  if (weatherApiKey) {
    try {
      const response = await fetch(
        `https://api.weatherapi.com/v1/current.json?key=${weatherApiKey}&q=${lat},${lng}&aqi=no`
      );
      
      if (!response.ok) {
        throw new Error(`WeatherAPI error: ${response.status}`);
      }
      
      const data = await response.json();
      const today = new Date();
      
      const currentWeather = {
        date: today.toISOString().split('T')[0],
        temperature: data.current.temp_c,
        rainfall: data.current.precip_mm || 0,
        humidity: data.current.humidity,
        windSpeed: data.current.wind_kph / 3.6, // Convert km/h to m/s
        heatwaveRisk: data.current.temp_c > 35 && (data.current.precip_mm || 0) < 2,
        et0: Math.max(0, (data.current.temp_c * 0.1) - 2),
        isCurrent: true,
        dataSource: 'WeatherAPI.com' as const,
      };
      
      // Store in database (silently fail if database unavailable)
      try {
        await createWeatherData({
          locationLat: lat,
          locationLng: lng,
          date: currentWeather.date,
          temperature: currentWeather.temperature,
          rainfall: currentWeather.rainfall,
          humidity: currentWeather.humidity,
          windSpeed: currentWeather.windSpeed,
        });
      } catch (dbError: any) {
        // Silently ignore database errors
        if (dbError?.code !== '3D000') {
          console.warn('Failed to store weather data (non-critical):', dbError?.message || dbError);
        }
      }
      
      return currentWeather;
    } catch (error) {
      console.error('WeatherAPI error:', error);
      // Fall through to mock data
    }
  }
  
  // No API keys configured - return error instead of mock data
  // This ensures only real-time data is used in production
  throw new Error('No weather API keys configured. Please add OPENWEATHERMAP_API_KEY or WEATHERAPI_KEY to .env.local for real-time weather data.');
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const lat = parseFloat(searchParams.get('lat') || '0');
    const lng = parseFloat(searchParams.get('lng') || '0');
    
    if (!lat || !lng) {
      return NextResponse.json(
        { error: 'Latitude and longitude are required' },
        { status: 400 }
      );
    }
    
    // Fetch real-time current weather data
    const currentWeather = await fetchCurrentWeather(lat, lng);
    return NextResponse.json(currentWeather);
  } catch (error) {
    console.error('Get current weather error:', error);
    return NextResponse.json(
      { error: 'Failed to get current weather' },
      { status: 500 }
    );
  }
}
