import { irrigationDataset, type IrrigationData } from "@/lib/mock-data/irrigation-data";

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function getIrrigationData(): Promise<IrrigationData[]> {
  await delay(300);
  return [...irrigationDataset];
}

export async function getIrrigationDataByMethod(
  method: IrrigationData["irrigationMethod"]
): Promise<IrrigationData[]> {
  await delay(300);
  return irrigationDataset.filter((data) => data.irrigationMethod === method);
}

export async function getIrrigationDataByDateRange(
  startDate: string,
  endDate: string
): Promise<IrrigationData[]> {
  await delay(300);
  return irrigationDataset.filter(
    (data) => data.sowingDate >= startDate && data.sowingDate <= endDate
  );
}

export async function getIrrigationStats() {
  await delay(300);
  
  const methods = ["Drip", "Sprinkler", "Flood", "Rainfed"] as const;
  const stats = methods.map((method) => {
    const methodData = irrigationDataset.filter((d) => d.irrigationMethod === method);
    const count = methodData.length;
    
    return {
      method,
      count,
      avgSoilMoisture: methodData.reduce((sum, d) => sum + d.soilMoisture, 0) / count,
      avgWaterUsage: methodData.reduce((sum, d) => sum + d.waterUsagePerDay, 0) / count,
      avgIrrigationEfficiency: methodData.reduce((sum, d) => sum + d.irrigationEfficiency, 0) / count,
      avgDroughtRiskScore: methodData.reduce((sum, d) => sum + d.droughtRiskScore, 0) / count,
      avgSoilDegradation: methodData.reduce((sum, d) => sum + d.soilDegradationIndex, 0) / count,
    };
  });

  return {
    overall: {
      totalRecords: irrigationDataset.length,
      avgSoilMoisture: irrigationDataset.reduce((sum, d) => sum + d.soilMoisture, 0) / irrigationDataset.length,
      avgWaterUsage: irrigationDataset.reduce((sum, d) => sum + d.waterUsagePerDay, 0) / irrigationDataset.length,
      avgIrrigationEfficiency: irrigationDataset.reduce((sum, d) => sum + d.irrigationEfficiency, 0) / irrigationDataset.length,
      avgDroughtRiskScore: irrigationDataset.reduce((sum, d) => sum + d.droughtRiskScore, 0) / irrigationDataset.length,
    },
    byMethod: stats,
  };
}

