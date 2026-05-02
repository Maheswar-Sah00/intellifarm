import { mockWeatherData } from '@/lib/mock-data/weather';
import type { WeatherData, WeatherForecast } from '@/types';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function getWeatherData(farmId: string, days: number = 30): Promise<WeatherData[]> {
  await delay(600);
  return mockWeatherData.slice(-days);
}

// Get weather data by coordinates (for onboarding)
export async function getWeatherDataByLocation(
  lat: number,
  lng: number,
  days: number = 7
): Promise<WeatherForecast[]> {
  await delay(600);
  
  // Generate forecast based on location
  const forecasts: WeatherForecast[] = [];
  const baseTemp = 25 + (lat - 17) * 0.5; // Temperature varies by latitude
  const baseRainfall = lat < 20 ? 15 : 8; // More rain in south
  
  for (let i = 0; i < days; i++) {
    const date = new Date();
    date.setDate(date.getDate() + i);
    
    const temp = baseTemp + (Math.random() * 10 - 5);
    const rainfall = Math.random() > 0.7 ? Math.random() * baseRainfall : 0;
    const heatwaveRisk = temp > 35 && rainfall < 2;
    
    // Calculate ET0 (simplified Penman-Monteith approximation)
    const et0 = Math.max(0, (temp * 0.1) + (rainfall * 0.05) - 2);
    
    forecasts.push({
      date: date.toISOString(),
      temperature: Math.round(temp * 10) / 10,
      rainfall: Math.round(rainfall * 10) / 10,
      humidity: 50 + Math.random() * 30,
      windSpeed: Math.random() * 15,
      heatwaveRisk,
      et0: Math.round(et0 * 10) / 10,
    });
  }
  
  return forecasts;
}

