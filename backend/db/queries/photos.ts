import { query } from '../connection';
import type { MLResult } from '@/types';

export interface MLResultRow {
  id: string;
  farm_id: string;
  image_url: string;
  label: string;
  confidence: number;
  bounding_boxes: any | null;
  suggested_actions: string[];
  created_at: Date;
}

export function mlResultRowToMLResult(row: MLResultRow): MLResult {
  return {
    id: row.id,
    farmId: row.farm_id,
    imageUrl: row.image_url,
    label: row.label,
    confidence: row.confidence,
    boundingBoxes: row.bounding_boxes || undefined,
    suggestedActions: row.suggested_actions || [],
    timestamp: row.created_at.toISOString(),
  };
}

export async function getMLResultsByFarmId(farmId: string): Promise<MLResult[]> {
  const result = await query(
    'SELECT * FROM ml_results WHERE farm_id = $1 ORDER BY created_at DESC',
    [farmId]
  );
  
  return result.rows.map(mlResultRowToMLResult);
}

export async function getMLResultById(id: string): Promise<MLResult | null> {
  const result = await query(
    'SELECT * FROM ml_results WHERE id = $1',
    [id]
  );
  
  if (result.rows.length === 0) return null;
  return mlResultRowToMLResult(result.rows[0]);
}

export async function createMLResult(mlData: Omit<MLResult, 'id' | 'timestamp'>): Promise<MLResult> {
  const result = await query(
    `INSERT INTO ml_results (
      farm_id, image_url, label, confidence, bounding_boxes, suggested_actions
    ) VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *`,
    [
      mlData.farmId,
      mlData.imageUrl,
      mlData.label,
      mlData.confidence,
      mlData.boundingBoxes ? JSON.stringify(mlData.boundingBoxes) : null,
      mlData.suggestedActions || [],
    ]
  );
  
  return mlResultRowToMLResult(result.rows[0]);
}
