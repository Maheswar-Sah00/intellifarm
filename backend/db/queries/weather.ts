import { query } from '../connection';
import type { WeatherData, WeatherForecast } from '@/types';

export interface WeatherDataRow {
  id: string;
  farm_id: string | null;
  location_lat: number;
  location_lng: number;
  date: Date;
  temperature: number;
  rainfall: number;
  humidity: number;
  wind_speed: number;
  created_at: Date;
}

export function weatherRowToWeatherData(row: WeatherDataRow): WeatherData {
  return {
    date: row.date.toISOString().split('T')[0],
    temperature: parseFloat(row.temperature.toString()),
    rainfall: parseFloat(row.rainfall.toString()),
    humidity: parseFloat(row.humidity.toString()),
    windSpeed: parseFloat(row.wind_speed.toString()),
  };
}

export async function getWeatherDataByFarmId(farmId: string, days: number = 30): Promise<WeatherData[]> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);
  
  const result = await query(
    `SELECT * FROM weather_data 
     WHERE farm_id = $1 AND date >= $2
     ORDER BY date DESC
     LIMIT $3`,
    [farmId, cutoffDate.toISOString().split('T')[0], days]
  );
  
  return result.rows.map(weatherRowToWeatherData);
}

export async function getWeatherDataByLocation(
  lat: number,
  lng: number,
  days: number = 7
): Promise<WeatherForecast[]> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);
  
  // Find weather data within 0.1 degree (approximately 11km)
  const result = await query(
    `SELECT * FROM weather_data 
     WHERE ABS(location_lat - $1) < 0.1 
       AND ABS(location_lng - $2) < 0.1
       AND date >= $3
     ORDER BY date DESC
     LIMIT $4`,
    [lat, lng, cutoffDate.toISOString().split('T')[0], days]
  );
  
  // Convert to forecast format (for now, same as WeatherData)
  return result.rows.map((row: WeatherDataRow) => ({
    date: row.date.toISOString().split('T')[0],
    temperature: parseFloat(row.temperature.toString()),
    rainfall: parseFloat(row.rainfall.toString()),
    humidity: parseFloat(row.humidity.toString()),
    windSpeed: parseFloat(row.wind_speed.toString()),
    heatwaveRisk: parseFloat(row.temperature.toString()) > 35 && parseFloat(row.rainfall.toString()) < 2,
    et0: Math.max(0, (parseFloat(row.temperature.toString()) * 0.1) + (parseFloat(row.rainfall.toString()) * 0.05) - 2),
  }));
}

export async function createWeatherData(
  data: {
    farmId?: string;
    locationLat: number;
    locationLng: number;
    date: string;
    temperature: number;
    rainfall: number;
    humidity: number;
    windSpeed: number;
  }
): Promise<WeatherDataRow> {
  const result = await query(
    `INSERT INTO weather_data (
      farm_id, location_lat, location_lng, date, temperature, rainfall, humidity, wind_speed
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    ON CONFLICT (location_lat, location_lng, date) 
    DO UPDATE SET 
      temperature = EXCLUDED.temperature,
      rainfall = EXCLUDED.rainfall,
      humidity = EXCLUDED.humidity,
      wind_speed = EXCLUDED.wind_speed
    RETURNING *`,
    [
      data.farmId || null,
      data.locationLat,
      data.locationLng,
      data.date,
      data.temperature,
      data.rainfall,
      data.humidity,
      data.windSpeed,
    ]
  );
  
  return result.rows[0];
}
