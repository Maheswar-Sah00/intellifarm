import { query } from '../connection';
import type { Activity } from '@/types';

export interface ActivityRow {
  id: string;
  farm_id: string;
  type: string;
  amount: number | null;
  unit: string | null;
  notes: string | null;
  photo_url: string | null;
  activity_date: Date;
  created_at: Date;
}

export function activityRowToActivity(row: ActivityRow): Activity {
  return {
    id: row.id,
    farmId: row.farm_id,
    type: row.type as Activity['type'],
    amount: row.amount ? parseFloat(row.amount.toString()) : undefined,
    unit: row.unit || undefined,
    notes: row.notes || undefined,
    photoUrl: row.photo_url || undefined,
    date: row.activity_date.toISOString().split('T')[0],
    timestamp: row.created_at.toISOString(),
  };
}

export async function getActivitiesByFarmId(farmId: string): Promise<Activity[]> {
  const result = await query(
    'SELECT * FROM activities WHERE farm_id = $1 ORDER BY activity_date DESC, created_at DESC',
    [farmId]
  );
  
  return result.rows.map(activityRowToActivity);
}

export async function getActivityById(id: string): Promise<Activity | null> {
  const result = await query(
    'SELECT * FROM activities WHERE id = $1',
    [id]
  );
  
  if (result.rows.length === 0) return null;
  return activityRowToActivity(result.rows[0]);
}

export async function createActivity(activityData: Omit<Activity, 'id' | 'timestamp'>): Promise<Activity> {
  const result = await query(
    `INSERT INTO activities (
      farm_id, type, amount, unit, notes, photo_url, activity_date
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *`,
    [
      activityData.farmId,
      activityData.type,
      activityData.amount || null,
      activityData.unit || null,
      activityData.notes || null,
      activityData.photoUrl || null,
      activityData.date,
    ]
  );
  
  return activityRowToActivity(result.rows[0]);
}

export async function updateActivity(id: string, updates: Partial<Activity>): Promise<Activity> {
  const fields: string[] = [];
  const values: any[] = [];
  let paramCount = 1;
  
  if (updates.type !== undefined) {
    fields.push(`type = $${paramCount++}`);
    values.push(updates.type);
  }
  
  if (updates.amount !== undefined) {
    fields.push(`amount = $${paramCount++}`);
    values.push(updates.amount || null);
  }
  
  if (updates.unit !== undefined) {
    fields.push(`unit = $${paramCount++}`);
    values.push(updates.unit || null);
  }
  
  if (updates.notes !== undefined) {
    fields.push(`notes = $${paramCount++}`);
    values.push(updates.notes || null);
  }
  
  if (updates.photoUrl !== undefined) {
    fields.push(`photo_url = $${paramCount++}`);
    values.push(updates.photoUrl || null);
  }
  
  if (updates.date !== undefined) {
    fields.push(`activity_date = $${paramCount++}`);
    values.push(updates.date);
  }
  
  if (fields.length === 0) {
    return (await getActivityById(id))!;
  }
  
  values.push(id);
  const result = await query(
    `UPDATE activities 
     SET ${fields.join(', ')}
     WHERE id = $${paramCount}
     RETURNING *`,
    values
  );
  
  return activityRowToActivity(result.rows[0]);
}

export async function deleteActivity(id: string): Promise<boolean> {
  const result = await query(
    'DELETE FROM activities WHERE id = $1',
    [id]
  );
  
  return result.rowCount !== null && result.rowCount > 0;
}
