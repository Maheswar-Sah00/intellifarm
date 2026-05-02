import { query } from '../connection';
import type { SatelliteData, NDVITrend } from '@/types';

export interface SatelliteDataRow {
  id: string;
  farm_id: string | null;
  location_lat: number;
  location_lng: number;
  date: Date;
  ndvi: number;
  moisture: number;
  greenness: number;
  imagery_url?: string | null;
  tile_info?: any | null;
  created_at: Date;
}

export function satelliteRowToSatelliteData(row: SatelliteDataRow): SatelliteData {
  return {
    date: row.date.toISOString().split('T')[0],
    ndvi: parseFloat(row.ndvi.toString()),
    moisture: row.moisture,
    greenness: row.greenness,
    imageryUrl: row.imagery_url || undefined,
    tileInfo: row.tile_info || undefined,
  };
}

export async function getSatelliteDataByFarmId(farmId: string, days: number = 30): Promise<SatelliteData[]> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);
  
  const result = await query(
    `SELECT * FROM satellite_data 
     WHERE farm_id = $1 AND date >= $2
     ORDER BY date DESC
     LIMIT $3`,
    [farmId, cutoffDate.toISOString().split('T')[0], days]
  );
  
  return result.rows.map(satelliteRowToSatelliteData);
}

export async function getSatelliteDataByLocation(
  lat: number,
  lng: number,
  days: number = 90
): Promise<SatelliteData[]> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);
  
  const result = await query(
    `SELECT * FROM satellite_data 
     WHERE ABS(location_lat - $1) < 0.1 
       AND ABS(location_lng - $2) < 0.1
       AND date >= $3
     ORDER BY date DESC
     LIMIT $4`,
    [lat, lng, cutoffDate.toISOString().split('T')[0], days]
  );
  
  return result.rows.map(satelliteRowToSatelliteData);
}

export async function getNDVITrendByLocation(
  lat: number,
  lng: number
): Promise<NDVITrend> {
  // Find satellite data within 0.1 degree (approximately 11km)
  const result = await query(
    `SELECT * FROM satellite_data 
     WHERE ABS(location_lat - $1) < 0.1 
       AND ABS(location_lng - $2) < 0.1
     ORDER BY date DESC
     LIMIT 31`,
    [lat, lng]
  );
  
  if (result.rows.length === 0) {
    // Return default if no data
    return {
      current: 0.5,
      average: 0.5,
      trend: 'stable',
      healthScore: 50,
      historicalData: [],
    };
  }
  
  const historicalData = result.rows
    .reverse()
    .map(satelliteRowToSatelliteData);
  
  const current = historicalData[historicalData.length - 1]?.ndvi || 0.5;
  const average = historicalData.reduce((sum, d) => sum + d.ndvi, 0) / historicalData.length;
  
  // Determine trend
  const recent = historicalData.slice(-7).reduce((sum, d) => sum + d.ndvi, 0) / Math.min(7, historicalData.length);
  const older = historicalData.slice(0, 7).reduce((sum, d) => sum + d.ndvi, 0) / Math.min(7, historicalData.length);
  const trend = recent > older + 0.05 ? 'increasing' : recent < older - 0.05 ? 'decreasing' : 'stable';
  
  // Calculate health score
  const healthScore = Math.min(100, Math.max(0, (current * 100) + (trend === 'increasing' ? 10 : trend === 'decreasing' ? -10 : 0)));
  
  return {
    current,
    average,
    trend,
    healthScore: Math.round(healthScore),
    historicalData,
  };
}

export async function createSatelliteData(
  data: {
    farmId?: string;
    locationLat: number;
    locationLng: number;
    date: string;
    ndvi: number;
    moisture: number;
    greenness: number;
    imageryUrl?: string;
    tileInfo?: any;
  }
): Promise<SatelliteDataRow> {
  const result = await query(
    `INSERT INTO satellite_data (
      farm_id, location_lat, location_lng, date, ndvi, moisture, greenness, imagery_url, tile_info
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    ON CONFLICT (location_lat, location_lng, date) 
    DO UPDATE SET 
      ndvi = EXCLUDED.ndvi,
      moisture = EXCLUDED.moisture,
      greenness = EXCLUDED.greenness,
      imagery_url = COALESCE(EXCLUDED.imagery_url, satellite_data.imagery_url),
      tile_info = COALESCE(EXCLUDED.tile_info, satellite_data.tile_info)
    RETURNING *`,
    [
      data.farmId || null,
      data.locationLat,
      data.locationLng,
      data.date,
      data.ndvi,
      data.moisture,
      data.greenness,
      data.imageryUrl || null,
      data.tileInfo ? JSON.stringify(data.tileInfo) : null,
    ]
  );
  
  return result.rows[0];
}

export async function getSatelliteDataByDate(
  lat: number,
  lng: number,
  date: string
): Promise<SatelliteData | null> {
  const result = await query(
    `SELECT * FROM satellite_data 
     WHERE ABS(location_lat - $1) < 0.1 
       AND ABS(location_lng - $2) < 0.1
       AND date = $3
     LIMIT 1`,
    [lat, lng, date]
  );
  
  if (result.rows.length === 0) {
    return null;
  }
  
  return satelliteRowToSatelliteData(result.rows[0]);
}
