import { query } from '../connection';
import type { ScheduledAction } from '@/types';

export interface ScheduledActionRow {
  id: string;
  farm_id: string;
  type: string;
  method: string | null;
  scheduled_date: Date;
  scheduled_time: string;
  reminder_enabled: boolean;
  sms_enabled: boolean;
  status: string;
  created_at: Date;
}

export function scheduledActionRowToScheduledAction(row: ScheduledActionRow): ScheduledAction {
  return {
    id: row.id,
    farmId: row.farm_id,
    type: row.type as ScheduledAction['type'],
    method: row.method as ScheduledAction['method'] || undefined,
    scheduledDate: row.scheduled_date.toISOString().split('T')[0],
    scheduledTime: row.scheduled_time,
    reminderEnabled: row.reminder_enabled,
    smsEnabled: row.sms_enabled,
    status: row.status as ScheduledAction['status'],
    createdAt: row.created_at.toISOString(),
  };
}

export async function getScheduledActionsByFarmId(farmId: string): Promise<ScheduledAction[]> {
  const result = await query(
    'SELECT * FROM scheduled_actions WHERE farm_id = $1 ORDER BY scheduled_date, scheduled_time',
    [farmId]
  );
  
  return result.rows.map(scheduledActionRowToScheduledAction);
}

export async function getScheduledActionById(id: string): Promise<ScheduledAction | null> {
  const result = await query(
    'SELECT * FROM scheduled_actions WHERE id = $1',
    [id]
  );
  
  if (result.rows.length === 0) return null;
  return scheduledActionRowToScheduledAction(result.rows[0]);
}

export async function createScheduledAction(
  actionData: Omit<ScheduledAction, 'id' | 'createdAt'>
): Promise<ScheduledAction> {
  const result = await query(
    `INSERT INTO scheduled_actions (
      farm_id, type, method, scheduled_date, scheduled_time,
      reminder_enabled, sms_enabled, status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *`,
    [
      actionData.farmId,
      actionData.type,
      actionData.method || null,
      actionData.scheduledDate,
      actionData.scheduledTime,
      actionData.reminderEnabled,
      actionData.smsEnabled,
      actionData.status || 'scheduled',
    ]
  );
  
  return scheduledActionRowToScheduledAction(result.rows[0]);
}

export async function updateScheduledAction(
  id: string,
  updates: Partial<ScheduledAction>
): Promise<ScheduledAction> {
  const fields: string[] = [];
  const values: any[] = [];
  let paramCount = 1;
  
  if (updates.type !== undefined) {
    fields.push(`type = $${paramCount++}`);
    values.push(updates.type);
  }
  
  if (updates.method !== undefined) {
    fields.push(`method = $${paramCount++}`);
    values.push(updates.method || null);
  }
  
  if (updates.scheduledDate !== undefined) {
    fields.push(`scheduled_date = $${paramCount++}`);
    values.push(updates.scheduledDate);
  }
  
  if (updates.scheduledTime !== undefined) {
    fields.push(`scheduled_time = $${paramCount++}`);
    values.push(updates.scheduledTime);
  }
  
  if (updates.reminderEnabled !== undefined) {
    fields.push(`reminder_enabled = $${paramCount++}`);
    values.push(updates.reminderEnabled);
  }
  
  if (updates.smsEnabled !== undefined) {
    fields.push(`sms_enabled = $${paramCount++}`);
    values.push(updates.smsEnabled);
  }
  
  if (updates.status !== undefined) {
    fields.push(`status = $${paramCount++}`);
    values.push(updates.status);
  }
  
  if (fields.length === 0) {
    return (await getScheduledActionById(id))!;
  }
  
  values.push(id);
  const result = await query(
    `UPDATE scheduled_actions 
     SET ${fields.join(', ')}
     WHERE id = $${paramCount}
     RETURNING *`,
    values
  );
  
  return scheduledActionRowToScheduledAction(result.rows[0]);
}

export async function deleteScheduledAction(id: string): Promise<boolean> {
  const result = await query(
    'DELETE FROM scheduled_actions WHERE id = $1',
    [id]
  );
  
  return result.rowCount !== null && result.rowCount > 0;
}
