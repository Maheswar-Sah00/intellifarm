import { query } from '../connection';
import type { Farm } from '@/types';

export interface FarmRow {
  id: string;
  user_id: string;
  name: string;
  area: number;
  crop: string | null;
  planting_date: Date | null;
  soil_type: 'Sandy' | 'Loamy' | 'Clay' | 'Unknown';
  location_lat: number;
  location_lng: number;
  location_polygon: any | null;
  health_score: number;
  region: string | null;
  created_at: Date;
  updated_at: Date;
}

export function farmRowToFarm(row: FarmRow): Farm {
  return {
    id: row.id,
    name: row.name,
    area: parseFloat(row.area.toString()),
    crop: row.crop || '',
    plantingDate: row.planting_date?.toISOString().split('T')[0] || '',
    soilType: row.soil_type,
    location: {
      lat: parseFloat(row.location_lat.toString()),
      lng: parseFloat(row.location_lng.toString()),
      polygon: row.location_polygon || undefined,
    },
    healthScore: row.health_score,
    lastUpdated: row.updated_at.toISOString(),
    region: row.region || undefined,
  };
}

export async function getFarms(): Promise<Farm[]> {
  try {
    const result = await query(
      'SELECT * FROM farms ORDER BY created_at DESC'
    );
    
    return result.rows.map(farmRowToFarm);
  } catch (dbError: any) {
    // If database doesn't exist, return empty array
    if (dbError?.code === '3D000' || dbError?.code === '42P01' || dbError?.message?.includes('does not exist')) {
      return [];
    }
    
    // Re-throw other database errors
    throw dbError;
  }
}

export async function getFarmsByUserId(userId: string): Promise<Farm[]> {
  try {
    const result = await query(
      'SELECT * FROM farms WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
    
    return result.rows.map(farmRowToFarm);
  } catch (dbError: any) {
    // If database doesn't exist, return empty array
    // Farms will be stored in localStorage/client-side state
    if (dbError?.code === '3D000' || dbError?.code === '42P01' || dbError?.message?.includes('does not exist')) {
      // Silently return empty array - database unavailable, using store fallback
      return [];
    }
    
    // Re-throw other database errors
    throw dbError;
  }
}

export async function getFarmById(id: string): Promise<Farm | null> {
  try {
    const result = await query(
      'SELECT * FROM farms WHERE id = $1',
      [id]
    );
    
    if (result.rows.length === 0) return null;
    return farmRowToFarm(result.rows[0]);
  } catch (dbError: any) {
    // If database doesn't exist, return null (farm might be in store)
    if (dbError?.code === '3D000' || dbError?.code === '42P01' || dbError?.message?.includes('does not exist')) {
      // Silently return null - database unavailable, API route will check store
      return null;
    }
    
    // Re-throw other database errors
    throw dbError;
  }
}

export async function createFarm(userId: string, farmData: Omit<Farm, 'id' | 'lastUpdated'>): Promise<Farm> {
  try {
    const result = await query(
      `INSERT INTO farms (
        user_id, name, area, crop, planting_date, soil_type,
        location_lat, location_lng, location_polygon, health_score, region
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *`,
      [
        userId,
        farmData.name,
        farmData.area,
        farmData.crop || null,
        farmData.plantingDate || null,
        farmData.soilType || 'Unknown',
        farmData.location.lat,
        farmData.location.lng,
        farmData.location.polygon ? JSON.stringify(farmData.location.polygon) : null,
        farmData.healthScore || 0,
        farmData.region || null,
      ]
    );
    
    return farmRowToFarm(result.rows[0]);
  } catch (dbError: any) {
    // Log the database error for debugging
    console.error('Database error in createFarm:', {
      code: dbError?.code,
      message: dbError?.message,
      name: dbError?.name,
      detail: dbError?.detail,
      constraint: dbError?.constraint,
    });
    
    // If database doesn't exist, connection fails, or any database error occurs,
    // create farm in memory as fallback
    // This allows the app to work even without database setup
    const isDatabaseError = 
      dbError?.code === '3D000' || // database does not exist
      dbError?.code === '42P01' || // relation does not exist
      dbError?.code === 'ECONNREFUSED' || // connection refused
      dbError?.code === 'ENOTFOUND' || // DNS lookup failed
      dbError?.code === 'ETIMEDOUT' || // connection timeout
      dbError?.code === '28P01' || // invalid password
      dbError?.code === '57P03' || // cannot connect now
      dbError?.name === 'ConnectionError' ||
      dbError?.name === 'TimeoutError' ||
      dbError?.message?.includes('does not exist') ||
      dbError?.message?.includes('connection') ||
      dbError?.message?.includes('timeout') ||
      dbError?.message?.includes('ECONNREFUSED') ||
      dbError?.message?.includes('getaddrinfo');
    
    if (isDatabaseError) {
      console.log('Database unavailable, creating fallback farm in memory');
      
      // Generate a temporary ID for in-memory farm
      const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const now = new Date();
      
      return {
        id: tempId,
        name: farmData.name,
        area: farmData.area,
        crop: farmData.crop || '',
        plantingDate: farmData.plantingDate || '',
        soilType: farmData.soilType || 'Unknown',
        location: farmData.location,
        healthScore: farmData.healthScore || 0,
        lastUpdated: now.toISOString(),
        region: farmData.region,
      };
    }
    
    // Re-throw other database errors (like constraint violations that need to be handled upstream)
    throw dbError;
  }
}

export async function updateFarm(id: string, updates: Partial<Farm>): Promise<Farm> {
  const fields: string[] = [];
  const values: any[] = [];
  let paramCount = 1;
  
  if (updates.name !== undefined) {
    fields.push(`name = $${paramCount++}`);
    values.push(updates.name);
  }
  
  if (updates.area !== undefined) {
    fields.push(`area = $${paramCount++}`);
    values.push(updates.area);
  }
  
  if (updates.crop !== undefined) {
    fields.push(`crop = $${paramCount++}`);
    values.push(updates.crop);
  }
  
  if (updates.plantingDate !== undefined) {
    fields.push(`planting_date = $${paramCount++}`);
    values.push(updates.plantingDate || null);
  }
  
  if (updates.soilType !== undefined) {
    fields.push(`soil_type = $${paramCount++}`);
    values.push(updates.soilType);
  }
  
  if (updates.location !== undefined) {
    fields.push(`location_lat = $${paramCount++}`);
    values.push(updates.location.lat);
    fields.push(`location_lng = $${paramCount++}`);
    values.push(updates.location.lng);
    if (updates.location.polygon !== undefined) {
      fields.push(`location_polygon = $${paramCount++}`);
      values.push(updates.location.polygon ? JSON.stringify(updates.location.polygon) : null);
    }
  }
  
  if (updates.healthScore !== undefined) {
    fields.push(`health_score = $${paramCount++}`);
    values.push(updates.healthScore);
  }
  
  if (updates.region !== undefined) {
    fields.push(`region = $${paramCount++}`);
    values.push(updates.region || null);
  }
  
  if (fields.length === 0) {
    return (await getFarmById(id))!;
  }
  
  values.push(id);
  const result = await query(
    `UPDATE farms 
     SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
     WHERE id = $${paramCount}
     RETURNING *`,
    values
  );
  
  return farmRowToFarm(result.rows[0]);
}

export async function deleteFarm(id: string): Promise<boolean> {
  const result = await query(
    'DELETE FROM farms WHERE id = $1',
    [id]
  );
  
  return result.rowCount !== null && result.rowCount > 0;
}
