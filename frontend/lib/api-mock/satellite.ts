import { mockSatelliteData } from '@/lib/mock-data/satellite';
import type { SatelliteData, NDVITrend } from '@/types';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function getSatelliteData(farmId: string, days: number = 30): Promise<SatelliteData[]> {
  await delay(800);
  // Simulate occasional satellite delay
  if (Math.random() > 0.8) {
    throw new Error('Satellite data temporarily unavailable');
  }
  return mockSatelliteData.slice(-days);
}

// Get NDVI trend by coordinates (for onboarding)
export async function getNDVITrendByLocation(
  lat: number,
  lng: number
): Promise<NDVITrend> {
  await delay(800);
  
  // Generate historical NDVI data
  const historicalData: SatelliteData[] = [];
  const baseNDVI = 0.5 + Math.random() * 0.3;
  
  for (let i = 30; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    
    // Simulate trend (slight variation)
    const ndvi = baseNDVI + (Math.random() * 0.2 - 0.1);
    
    historicalData.push({
      date: date.toISOString(),
      ndvi: Math.max(0, Math.min(1, ndvi)),
      moisture: 40 + Math.random() * 40,
      greenness: 50 + Math.random() * 40,
    });
  }
  
  const current = historicalData[historicalData.length - 1].ndvi;
  const average = historicalData.reduce((sum, d) => sum + d.ndvi, 0) / historicalData.length;
  
  // Determine trend
  const recent = historicalData.slice(-7).reduce((sum, d) => sum + d.ndvi, 0) / 7;
  const older = historicalData.slice(0, 7).reduce((sum, d) => sum + d.ndvi, 0) / 7;
  const trend = recent > older + 0.05 ? 'increasing' : recent < older - 0.05 ? 'decreasing' : 'stable';
  
  // Calculate health score (0-100)
  const healthScore = Math.min(100, Math.max(0, (current * 100) + (trend === 'increasing' ? 10 : trend === 'decreasing' ? -10 : 0)));
  
  return {
    current,
    average,
    trend,
    healthScore: Math.round(healthScore),
    historicalData,
  };
}

