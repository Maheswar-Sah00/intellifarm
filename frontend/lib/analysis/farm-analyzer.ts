import type {
  FarmAnalysis,
  WeatherForecast,
  NDVITrend,
  IrrigationMethod,
} from '@/types';

interface AnalysisInput {
  weatherData: WeatherForecast[];
  ndviTrend: NDVITrend | null;
  irrigationMethod?: IrrigationMethod;
  cropPreference?: string;
}

export function analyzeFarmConditions(input: AnalysisInput): FarmAnalysis {
  const { weatherData, ndviTrend, irrigationMethod, cropPreference } = input;

  // Analyze climate suitability
  const climateSuitability = analyzeClimateSuitability(weatherData);

  // Analyze water availability
  const waterAvailability = analyzeWaterAvailability(
    irrigationMethod,
    weatherData
  );

  // Analyze satellite signals (use default if ndviTrend is null)
  const satelliteSignals = ndviTrend ? analyzeSatelliteSignals(ndviTrend) : {
    score: 50,
    ndviHealth: 50,
    trend: 'stable' as const,
    historicalPerformance: 'moderate' as const,
  };

  // Analyze risks
  const risks = analyzeRisks(weatherData, waterAvailability, ndviTrend);

  return {
    climateSuitability,
    waterAvailability,
    satelliteSignals,
    risks,
  };
}

function analyzeClimateSuitability(weatherData: WeatherForecast[]) {
  const avgTemp = weatherData.reduce((sum, w) => sum + w.temperature, 0) / weatherData.length;
  const totalRainfall = weatherData.reduce((sum, w) => sum + w.rainfall, 0);
  const heatwaveDays = weatherData.filter((w) => w.heatwaveRisk).length;
  const avgET0 = weatherData.reduce((sum, w) => sum + w.et0, 0) / weatherData.length;

  // Temperature suitability (20-35°C is ideal)
  const temperatureSuitable = avgTemp >= 20 && avgTemp <= 35;
  const tempScore = temperatureSuitable ? 100 : avgTemp < 20 ? (avgTemp / 20) * 100 : ((40 - avgTemp) / 5) * 100;

  // Rainfall adequacy (at least 50mm in 7 days for most crops)
  const rainfallAdequate = totalRainfall >= 50;
  const rainfallScore = Math.min(100, (totalRainfall / 50) * 100);

  // Heatwave warning
  const heatwaveWarning = heatwaveDays > 2;

  // Overall climate score
  const score = Math.round((tempScore * 0.5 + rainfallScore * 0.3 + (heatwaveWarning ? 50 : 100) * 0.2));

  return {
    score: Math.max(0, Math.min(100, score)),
    temperatureSuitable,
    rainfallAdequate,
    heatwaveWarning,
    et0: Math.round(avgET0 * 10) / 10,
  };
}

function analyzeWaterAvailability(
  irrigationMethod: IrrigationMethod | undefined,
  weatherData: WeatherForecast[]
) {
  const totalRainfall = weatherData.reduce((sum, w) => sum + w.rainfall, 0);
  const avgET0 = weatherData.reduce((sum, w) => sum + w.et0, 0) / weatherData.length;

  // Irrigation sufficiency
  let irrigationSufficient = false;
  if (irrigationMethod === 'Drip') {
    irrigationSufficient = true; // Drip is efficient
  } else if (irrigationMethod === 'Flood') {
    irrigationSufficient = totalRainfall < 30; // Flood needs less rain
  } else if (irrigationMethod === 'Rainfed') {
    irrigationSufficient = totalRainfall >= 50; // Rainfed needs more rain
  } else {
    // No irrigation specified, assume moderate
    irrigationSufficient = totalRainfall >= 30;
  }

  // Drought risk assessment
  const waterDeficit = avgET0 * 7 - totalRainfall;
  let droughtRisk: 'low' | 'medium' | 'high' = 'low';
  if (waterDeficit > 20) {
    droughtRisk = 'high';
  } else if (waterDeficit > 10) {
    droughtRisk = 'medium';
  }

  // Water stress probability
  const waterStressProbability = Math.min(100, Math.max(0, (waterDeficit / 20) * 100));

  // Score calculation
  let score = 100;
  if (!irrigationSufficient) score -= 30;
  if (droughtRisk === 'high') score -= 40;
  else if (droughtRisk === 'medium') score -= 20;
  if (waterStressProbability > 50) score -= 20;

  return {
    score: Math.max(0, Math.min(100, score)),
    irrigationSufficient,
    droughtRisk,
    waterStressProbability: Math.round(waterStressProbability),
  };
}

function analyzeSatelliteSignals(ndviTrend: NDVITrend) {
  const { current, average, trend, healthScore } = ndviTrend;

  // NDVI health score (already calculated)
  const ndviHealth = healthScore;

  // Trend assessment
  const trendAssessment: 'healthy' | 'declining' | 'stable' =
    trend === 'increasing' ? 'healthy' : trend === 'decreasing' ? 'declining' : 'stable';

  // Historical performance
  const performanceDiff = current - average;
  const historicalPerformance =
    performanceDiff > 0.1 ? 'strong' : performanceDiff > -0.1 ? 'moderate' : 'weak';

  // Overall satellite score
  const score = Math.round(ndviHealth * 0.7 + (trend === 'increasing' ? 20 : trend === 'stable' ? 10 : 0));

  return {
    score: Math.max(0, Math.min(100, score)),
    ndviHealth,
    trend: trendAssessment,
    historicalPerformance,
  };
}

function analyzeRisks(
  weatherData: WeatherForecast[],
  waterAvailability: { waterStressProbability: number },
  ndviTrend: NDVITrend | null
) {
  const avgTemp = weatherData.reduce((sum, w) => sum + w.temperature, 0) / weatherData.length;
  const heatwaveDays = weatherData.filter((w) => w.heatwaveRisk).length;
  const humidity = weatherData.reduce((sum, w) => sum + w.humidity, 0) / weatherData.length;
  const totalRainfall = weatherData.reduce((sum, w) => sum + w.rainfall, 0);

  // Pest probability (higher with high temp, high humidity, low NDVI)
  // Use default NDVI of 0.5 if not available
  const ndviValue = ndviTrend?.current ?? 0.5;
  const pestProbability = Math.min(
    100,
    Math.max(0, (avgTemp - 25) * 2 + (humidity - 50) * 0.5 + (1 - ndviValue) * 30)
  );

  // Water stress risk (from water availability analysis)
  const waterStressRisk = waterAvailability.waterStressProbability;

  // Temperature stress (extreme temperatures)
  const temperatureStress = Math.min(100, Math.max(0, (Math.abs(avgTemp - 28) / 10) * 100 + heatwaveDays * 10));

  // Nutrient deficiency likelihood (based on weather and NDVI)
  const nutrientDeficiencyLikelihood = Math.min(
    100,
    (1 - ndviValue) * 50 + (totalRainfall < 30 ? 20 : 0)
  );

  return {
    pestProbability: Math.round(pestProbability),
    waterStressRisk: Math.round(waterStressRisk),
    temperatureStress: Math.round(temperatureStress),
    nutrientDeficiencyLikelihood: Math.round(nutrientDeficiencyLikelihood),
  };
}
