import { query } from '../connection';
import type { Alert } from '@/types';

export interface AlertRow {
  id: string;
  farm_id: string;
  type: string;
  severity: string;
  title: string;
  message: string;
  reasoning: string | null;
  data_sources: string[];
  recommended_actions: string[];
  confidence: number;
  resolved: boolean;
  resolved_at: Date | null;
  resolved_note: string | null;
  created_at: Date;
}

export function alertRowToAlert(row: AlertRow, farmName: string): Alert {
  return {
    id: row.id,
    farmId: row.farm_id,
    farmName,
    type: row.type as Alert['type'],
    severity: row.severity as Alert['severity'],
    title: row.title,
    message: row.message,
    reasoning: row.reasoning || '',
    dataSources: row.data_sources || [],
    recommendedActions: row.recommended_actions || [],
    confidence: row.confidence,
    timestamp: row.created_at.toISOString(),
    resolved: row.resolved,
    resolvedAt: row.resolved_at?.toISOString(),
    resolvedNote: row.resolved_note || undefined,
  };
}

export async function getAlerts(farmId?: string): Promise<Alert[]> {
  try {
    let result;
    
    if (farmId) {
      result = await query(
        `SELECT a.*, f.name as farm_name 
         FROM alerts a
         JOIN farms f ON a.farm_id = f.id
         WHERE a.farm_id = $1
         ORDER BY a.created_at DESC`,
        [farmId]
      );
    } else {
      result = await query(
        `SELECT a.*, f.name as farm_name 
         FROM alerts a
         JOIN farms f ON a.farm_id = f.id
         ORDER BY a.created_at DESC`
      );
    }
    
    return result.rows.map((row: AlertRow & { farm_name: string }) =>
      alertRowToAlert(row, row.farm_name)
    );
  } catch (dbError: any) {
    // If database doesn't exist, return empty array
    // Alerts can be generated client-side if needed
    if (dbError?.code === '3D000' || dbError?.code === '42P01' || dbError?.message?.includes('does not exist')) {
      // Silently return empty array - database unavailable
      return [];
    }
    
    // Re-throw other database errors
    throw dbError;
  }
}

export async function getAlertById(id: string): Promise<Alert | null> {
  const result = await query(
    `SELECT a.*, f.name as farm_name 
     FROM alerts a
     JOIN farms f ON a.farm_id = f.id
     WHERE a.id = $1`,
    [id]
  );
  
  if (result.rows.length === 0) return null;
  
  const row = result.rows[0] as AlertRow & { farm_name: string };
  return alertRowToAlert(row, row.farm_name);
}

export async function createAlert(alertData: Omit<Alert, 'id' | 'timestamp' | 'farmName'>): Promise<Alert> {
  const result = await query(
    `INSERT INTO alerts (
      farm_id, type, severity, title, message, reasoning,
      data_sources, recommended_actions, confidence
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *`,
    [
      alertData.farmId,
      alertData.type,
      alertData.severity,
      alertData.title,
      alertData.message,
      alertData.reasoning || null,
      alertData.dataSources || [],
      alertData.recommendedActions || [],
      alertData.confidence,
    ]
  );
  
  const farmResult = await query('SELECT name, user_id FROM farms WHERE id = $1', [alertData.farmId]);
  const farmName = farmResult.rows[0]?.name || 'Unknown Farm';
  const userId = farmResult.rows[0]?.user_id;
  
  const alert = alertRowToAlert(result.rows[0], farmName);
  
  // SMS notifications removed - Twilio service has been removed
  // Alerts are now only available through the app interface
  
  return alert;
}

export async function resolveAlert(id: string, note?: string): Promise<Alert> {
  const result = await query(
    `UPDATE alerts 
     SET resolved = true, resolved_at = CURRENT_TIMESTAMP, resolved_note = $1
     WHERE id = $2
     RETURNING *`,
    [note || null, id]
  );
  
  if (result.rows.length === 0) {
    throw new Error('Alert not found');
  }
  
  const farmResult = await query(
    'SELECT name FROM farms WHERE id = $1',
    [result.rows[0].farm_id]
  );
  const farmName = farmResult.rows[0]?.name || 'Unknown Farm';
  
  return alertRowToAlert(result.rows[0], farmName);
}

export async function bulkResolveAlerts(ids: string[], note?: string): Promise<number> {
  const result = await query(
    `UPDATE alerts 
     SET resolved = true, resolved_at = CURRENT_TIMESTAMP, resolved_note = $1
     WHERE id = ANY($2::uuid[])
     RETURNING id`,
    [note || null, ids]
  );
  
  return result.rowCount || 0;
}
