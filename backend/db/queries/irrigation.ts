import { query } from '../connection';
import type { IrrigationData } from '@/frontend/lib/mock-data/irrigation-data';

export interface IrrigationDataRow {
  id: string;
  farm_id: string | null;
  irrigation_method: string;
  sowing_date: Date;
  soil_moisture: number;
  water_usage_per_day: number;
  irrigation_efficiency: number;
  drought_risk_score: number;
  soil_degradation_index: number;
  created_at: Date;
}

export function irrigationRowToIrrigationData(row: IrrigationDataRow): IrrigationData {
  return {
    irrigationMethod: row.irrigation_method as IrrigationData['irrigationMethod'],
    sowingDate: row.sowing_date.toISOString().split('T')[0],
    soilMoisture: row.soil_moisture,
    waterUsagePerDay: parseFloat(row.water_usage_per_day.toString()),
    irrigationEfficiency: row.irrigation_efficiency,
    droughtRiskScore: parseFloat(row.drought_risk_score.toString()),
    soilDegradationIndex: row.soil_degradation_index,
  };
}

export async function getIrrigationData(farmId?: string): Promise<IrrigationData[]> {
  let result;
  
  if (farmId) {
    result = await query(
      'SELECT * FROM irrigation_data WHERE farm_id = $1 ORDER BY sowing_date DESC',
      [farmId]
    );
  } else {
    result = await query('SELECT * FROM irrigation_data ORDER BY sowing_date DESC');
  }
  
  return result.rows.map(irrigationRowToIrrigationData);
}

export async function getIrrigationDataByMethod(method: string): Promise<IrrigationData[]> {
  const result = await query(
    'SELECT * FROM irrigation_data WHERE irrigation_method = $1 ORDER BY sowing_date DESC',
    [method]
  );
  
  return result.rows.map(irrigationRowToIrrigationData);
}

export async function getIrrigationStats() {
  const result = await query(`
    SELECT 
      irrigation_method,
      COUNT(*) as count,
      AVG(soil_moisture) as avg_soil_moisture,
      AVG(water_usage_per_day) as avg_water_usage,
      AVG(irrigation_efficiency) as avg_irrigation_efficiency,
      AVG(drought_risk_score) as avg_drought_risk_score,
      AVG(soil_degradation_index) as avg_soil_degradation
    FROM irrigation_data
    GROUP BY irrigation_method
  `);
  
  const byMethod = result.rows.map((row: any) => ({
    method: row.irrigation_method,
    count: parseInt(row.count),
    avgSoilMoisture: Math.round(parseFloat(row.avg_soil_moisture)),
    avgWaterUsage: parseFloat(row.avg_water_usage),
    avgIrrigationEfficiency: Math.round(parseFloat(row.avg_irrigation_efficiency)),
    avgDroughtRiskScore: parseFloat(row.avg_drought_risk_score),
    avgSoilDegradation: Math.round(parseFloat(row.avg_soil_degradation)),
  }));
  
  const overallResult = await query(`
    SELECT 
      COUNT(*) as total_records,
      AVG(soil_moisture) as avg_soil_moisture,
      AVG(water_usage_per_day) as avg_water_usage,
      AVG(irrigation_efficiency) as avg_irrigation_efficiency,
      AVG(drought_risk_score) as avg_drought_risk_score
    FROM irrigation_data
  `);
  
  const overall = overallResult.rows[0];
  
  return {
    overall: {
      totalRecords: parseInt(overall.total_records),
      avgSoilMoisture: Math.round(parseFloat(overall.avg_soil_moisture)),
      avgWaterUsage: parseFloat(overall.avg_water_usage),
      avgIrrigationEfficiency: Math.round(parseFloat(overall.avg_irrigation_efficiency)),
      avgDroughtRiskScore: parseFloat(overall.avg_drought_risk_score),
    },
    byMethod,
  };
}

export async function createIrrigationData(data: IrrigationData & { farmId?: string }): Promise<IrrigationDataRow> {
  const result = await query(
    `INSERT INTO irrigation_data (
      farm_id, irrigation_method, sowing_date, soil_moisture,
      water_usage_per_day, irrigation_efficiency, drought_risk_score, soil_degradation_index
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *`,
    [
      data.farmId || null,
      data.irrigationMethod,
      data.sowingDate,
      data.soilMoisture,
      data.waterUsagePerDay,
      data.irrigationEfficiency,
      data.droughtRiskScore,
      data.soilDegradationIndex,
    ]
  );
  
  return result.rows[0];
}
