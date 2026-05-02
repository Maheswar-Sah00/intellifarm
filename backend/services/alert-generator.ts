/**
 * Alert Generation Service
 * 
 * Monitors real-time data from weather, satellite, and other APIs
 * to automatically generate alerts for farms.
 */

import type { Alert, Farm, WeatherForecast, NDVITrend, FarmAnalysis } from '@/types';
import { getFarms } from '@/db/queries/farms';
import { createAlert, getAlerts } from '@/db/queries/alerts';
import { query } from '@/db/connection';

export interface AlertGenerationContext {
  farm: Farm;
  weatherData?: WeatherForecast[];
  ndviTrend?: NDVITrend;
  farmAnalysis?: FarmAnalysis;
  currentWeather?: {
    temperature: number;
    rainfall: number;
    humidity: number;
    windSpeed: number;
    heatwaveRisk: boolean;
  };
}

/**
 * Generate alerts for a single farm based on real-time data
 */
export async function generateAlertsForFarm(context: AlertGenerationContext): Promise<Alert[]> {
  const { farm, weatherData, ndviTrend, farmAnalysis, currentWeather } = context;
  const newAlerts: Alert[] = [];

  // Check existing alerts to avoid duplicates
  const existingAlerts = await getAlerts(farm.id);
  const existingAlertTypes = new Set(
    existingAlerts
      .filter(a => !a.resolved)
      .map(a => `${a.type}-${a.severity}`)
  );

  // 1. Weather-based alerts
  if (weatherData && weatherData.length > 0) {
    const weatherAlerts = generateWeatherAlerts(farm, weatherData, currentWeather);
    for (const alert of weatherAlerts) {
      const alertKey = `${alert.type}-${alert.severity}`;
      if (!existingAlertTypes.has(alertKey)) {
        newAlerts.push(alert);
        existingAlertTypes.add(alertKey);
      }
    }
  }

  // 2. Satellite/NDVI-based alerts
  if (ndviTrend) {
    const satelliteAlerts = generateSatelliteAlerts(farm, ndviTrend);
    for (const alert of satelliteAlerts) {
      const alertKey = `${alert.type}-${alert.severity}`;
      if (!existingAlertTypes.has(alertKey)) {
        newAlerts.push(alert);
        existingAlertTypes.add(alertKey);
      }
    }
  }

  // 3. Water stress alerts
  if (farmAnalysis?.waterAvailability) {
    const waterAlerts = generateWaterStressAlerts(farm, farmAnalysis);
    for (const alert of waterAlerts) {
      const alertKey = `${alert.type}-${alert.severity}`;
      if (!existingAlertTypes.has(alertKey)) {
        newAlerts.push(alert);
        existingAlertTypes.add(alertKey);
      }
    }
  }

  // 4. Pest and disease alerts (from ML predictions)
  if (farmAnalysis?.risks) {
    const riskAlerts = generateRiskAlerts(farm, farmAnalysis);
    for (const alert of riskAlerts) {
      const alertKey = `${alert.type}-${alert.severity}`;
      if (!existingAlertTypes.has(alertKey)) {
        newAlerts.push(alert);
        existingAlertTypes.add(alertKey);
      }
    }
  }

  // Save alerts to database
  const savedAlerts: Alert[] = [];
  for (const alert of newAlerts) {
    try {
      const saved = await createAlert(alert);
      savedAlerts.push(saved);
    } catch (error) {
      console.error(`Failed to save alert for farm ${farm.id}:`, error);
    }
  }

  return savedAlerts;
}

/**
 * Generate weather-based alerts
 */
function generateWeatherAlerts(
  farm: Farm,
  weatherData: WeatherForecast[],
  currentWeather?: AlertGenerationContext['currentWeather']
): Alert[] {
  const alerts: Alert[] = [];
  const avgTemp = weatherData.reduce((sum, w) => sum + w.temperature, 0) / weatherData.length;
  const totalRainfall = weatherData.reduce((sum, w) => sum + w.rainfall, 0);
  const heatwaveDays = weatherData.filter(w => w.heatwaveRisk).length;
  const highTempDays = weatherData.filter(w => w.temperature > 35).length;
  const lowTempDays = weatherData.filter(w => w.temperature < 10).length;
  const excessiveRain = weatherData.filter(w => w.rainfall > 50).length;

  // Heatwave alert
  if (heatwaveDays >= 2 || highTempDays >= 3) {
    alerts.push({
      farmId: farm.id,
      farmName: farm.name,
      type: 'weather',
      severity: heatwaveDays >= 3 ? 'critical' : 'warn',
      title: `Heatwave Warning - ${heatwaveDays} Days`,
      message: `High temperatures expected for ${heatwaveDays} days. Maximum temperature: ${Math.max(...weatherData.map(w => w.temperature)).toFixed(1)}°C`,
      reasoning: `Extended heatwave conditions detected. Average temperature: ${avgTemp.toFixed(1)}°C over next ${weatherData.length} days.`,
      dataSources: ['Weather API', 'Forecast Data'],
      recommendedActions: [
        'Increase irrigation frequency',
        'Apply shade covers if possible',
        'Monitor soil moisture closely',
        'Consider adjusting planting schedule'
      ],
      confidence: Math.min(95, 70 + (heatwaveDays * 5)),
      timestamp: new Date().toISOString(),
      resolved: false,
    });
  }

  // Frost/Cold alert
  if (lowTempDays >= 2) {
    alerts.push({
      farmId: farm.id,
      farmName: farm.name,
      type: 'weather',
      severity: lowTempDays >= 3 ? 'critical' : 'warn',
      title: `Frost Risk - ${lowTempDays} Cold Days`,
      message: `Temperatures dropping below 10°C for ${lowTempDays} days. Minimum: ${Math.min(...weatherData.map(w => w.temperature)).toFixed(1)}°C`,
      reasoning: `Cold weather conditions detected. Risk of frost damage to crops.`,
      dataSources: ['Weather API', 'Forecast Data'],
      recommendedActions: [
        'Cover sensitive crops',
        'Apply frost protection measures',
        'Delay irrigation to prevent ice formation',
        'Monitor temperature closely'
      ],
      confidence: Math.min(90, 65 + (lowTempDays * 8)),
      timestamp: new Date().toISOString(),
      resolved: false,
    });
  }

  // Excessive rainfall alert
  if (excessiveRain >= 2 || totalRainfall > 200) {
    alerts.push({
      farmId: farm.id,
      farmName: farm.name,
      type: 'water_stress',
      severity: excessiveRain >= 3 || totalRainfall > 300 ? 'critical' : 'warn',
      title: `Excessive Rainfall Warning`,
      message: `Heavy rainfall expected: ${totalRainfall.toFixed(0)}mm over next ${weatherData.length} days`,
      reasoning: `Excessive rainfall can cause waterlogging, root rot, and nutrient leaching.`,
      dataSources: ['Weather API', 'Forecast Data'],
      recommendedActions: [
        'Ensure proper drainage',
        'Monitor for waterlogging',
        'Delay fertilizer application',
        'Check for disease risk (fungal)'
      ],
      confidence: Math.min(90, 60 + (excessiveRain * 10)),
      timestamp: new Date().toISOString(),
      resolved: false,
    });
  }

  // Drought alert
  if (totalRainfall < 20 && weatherData.length >= 7) {
    alerts.push({
      farmId: farm.id,
      farmName: farm.name,
      type: 'water_stress',
      severity: totalRainfall < 10 ? 'critical' : 'warn',
      title: `Drought Conditions`,
      message: `Low rainfall expected: ${totalRainfall.toFixed(0)}mm over next ${weatherData.length} days`,
      reasoning: `Insufficient rainfall forecasted. Evapotranspiration (ET0) may exceed precipitation.`,
      dataSources: ['Weather API', 'Forecast Data'],
      recommendedActions: [
        'Increase irrigation frequency',
        'Monitor soil moisture levels',
        'Consider mulching to retain moisture',
        'Adjust crop water requirements'
      ],
      confidence: Math.min(85, 55 + (20 - totalRainfall) * 2),
      timestamp: new Date().toISOString(),
      resolved: false,
    });
  }

  return alerts;
}

/**
 * Generate satellite/NDVI-based alerts
 */
function generateSatelliteAlerts(farm: Farm, ndviTrend: NDVITrend): Alert[] {
  const alerts: Alert[] = [];
  const { current, average, trend, healthScore } = ndviTrend;

  // Declining NDVI alert
  if (trend === 'decreasing' && current < average - 0.1) {
    const declinePercent = ((average - current) / average) * 100;
    alerts.push({
      farmId: farm.id,
      farmName: farm.name,
      type: 'disease',
      severity: declinePercent > 20 ? 'critical' : declinePercent > 10 ? 'warn' : 'info',
      title: `Crop Health Declining`,
      message: `NDVI decreased by ${declinePercent.toFixed(1)}% (${current.toFixed(2)} vs ${average.toFixed(2)} average)`,
      reasoning: `Satellite imagery shows declining vegetation health. This could indicate stress, disease, or nutrient deficiency.`,
      dataSources: ['Satellite API', 'NDVI Analysis'],
      recommendedActions: [
        'Inspect crops for visible signs of stress',
        'Check for pest or disease symptoms',
        'Review nutrient levels',
        'Consider soil testing',
        'Take field photos for analysis'
      ],
      confidence: Math.min(90, 60 + declinePercent * 1.5),
      timestamp: new Date().toISOString(),
      resolved: false,
    });
  }

  // Low health score alert
  if (healthScore < 50) {
    alerts.push({
      farmId: farm.id,
      farmName: farm.name,
      type: 'other',
      severity: healthScore < 30 ? 'critical' : 'warn',
      title: `Low Crop Health Score: ${healthScore}/100`,
      message: `Overall crop health is below optimal levels based on satellite analysis`,
      reasoning: `NDVI health score of ${healthScore}/100 indicates suboptimal crop conditions.`,
      dataSources: ['Satellite API', 'NDVI Analysis'],
      recommendedActions: [
        'Conduct field inspection',
        'Review recent farming practices',
        'Check irrigation and nutrient application',
        'Consider consulting agricultural expert'
      ],
      confidence: 75,
      timestamp: new Date().toISOString(),
      resolved: false,
    });
  }

  return alerts;
}

/**
 * Generate water stress alerts
 */
function generateWaterStressAlerts(farm: Farm, analysis: FarmAnalysis): Alert[] {
  const alerts: Alert[] = [];
  const { waterAvailability, risks } = analysis;

  // High water stress risk
  if (risks.waterStressRisk > 60) {
    alerts.push({
      farmId: farm.id,
      farmName: farm.name,
      type: 'water_stress',
      severity: risks.waterStressRisk > 80 ? 'critical' : 'warn',
      title: `High Water Stress Risk: ${risks.waterStressRisk}%`,
      message: `Water stress probability is ${risks.waterStressRisk}%. ${waterAvailability.droughtRisk === 'high' ? 'Drought risk: High' : waterAvailability.droughtRisk === 'medium' ? 'Drought risk: Medium' : ''}`,
      reasoning: `Analysis indicates high probability of water stress. Irrigation may be insufficient or rainfall inadequate.`,
      dataSources: ['Weather API', 'Soil Data', 'Farm Analysis'],
      recommendedActions: [
        'Increase irrigation frequency',
        'Check irrigation system efficiency',
        'Monitor soil moisture levels',
        'Consider drought-resistant crop varieties',
        waterAvailability.irrigationSufficient ? 'Verify irrigation coverage' : 'Improve irrigation setup'
      ],
      confidence: risks.waterStressRisk,
      timestamp: new Date().toISOString(),
      resolved: false,
    });
  }

  // Drought risk alert
  if (waterAvailability.droughtRisk === 'high') {
    alerts.push({
      farmId: farm.id,
      farmName: farm.name,
      type: 'water_stress',
      severity: 'critical',
      title: `Drought Risk: High`,
      message: `High drought risk detected. Water availability score: ${waterAvailability.score}/100`,
      reasoning: `Water availability analysis indicates high drought risk. Immediate action may be required.`,
      dataSources: ['Weather API', 'Soil Data', 'ET0 Analysis'],
      recommendedActions: [
        'Implement water conservation measures',
        'Prioritize critical crop areas',
        'Consider water storage solutions',
        'Review crop water requirements',
        'Contact water management expert'
      ],
      confidence: 85,
      timestamp: new Date().toISOString(),
      resolved: false,
    });
  }

  return alerts;
}

/**
 * Generate risk-based alerts (pest, disease, nutrient)
 */
function generateRiskAlerts(farm: Farm, analysis: FarmAnalysis): Alert[] {
  const alerts: Alert[] = [];
  const { risks } = analysis;

  // High pest probability
  if (risks.pestProbability > 60) {
    alerts.push({
      farmId: farm.id,
      farmName: farm.name,
      type: 'pest',
      severity: risks.pestProbability > 80 ? 'critical' : 'warn',
      title: `High Pest Risk: ${risks.pestProbability}%`,
      message: `Pest probability is elevated. Conditions favor pest activity.`,
      reasoning: `ML analysis indicates ${risks.pestProbability}% probability of pest issues based on weather, crop health, and historical data.`,
      dataSources: ['ML Model', 'Weather Data', 'Satellite Data'],
      recommendedActions: [
        'Inspect crops for pest signs',
        'Consider preventive treatments',
        'Monitor crop health closely',
        'Review pest management plan',
        'Take field photos for identification'
      ],
      confidence: risks.pestProbability,
      timestamp: new Date().toISOString(),
      resolved: false,
    });
  }

  // Nutrient deficiency risk
  if (risks.nutrientDeficiencyLikelihood > 60) {
    alerts.push({
      farmId: farm.id,
      farmName: farm.name,
      type: 'nutrient',
      severity: risks.nutrientDeficiencyLikelihood > 80 ? 'critical' : 'warn',
      title: `Nutrient Deficiency Risk: ${risks.nutrientDeficiencyLikelihood}%`,
      message: `High likelihood of nutrient deficiency detected.`,
      reasoning: `Analysis suggests ${risks.nutrientDeficiencyLikelihood}% probability of nutrient deficiency based on soil conditions and crop health.`,
      dataSources: ['ML Model', 'Soil Data', 'Crop Analysis'],
      recommendedActions: [
        'Conduct soil nutrient testing',
        'Review fertilizer application schedule',
        'Check for nutrient deficiency symptoms',
        'Consider foliar feeding',
        'Consult with agronomist'
      ],
      confidence: risks.nutrientDeficiencyLikelihood,
      timestamp: new Date().toISOString(),
      resolved: false,
    });
  }

  // Temperature stress
  if (risks.temperatureStress > 60) {
    alerts.push({
      farmId: farm.id,
      farmName: farm.name,
      type: 'weather',
      severity: risks.temperatureStress > 80 ? 'critical' : 'warn',
      title: `Temperature Stress Risk: ${risks.temperatureStress}%`,
      message: `Crops may experience temperature stress due to extreme conditions.`,
      reasoning: `Temperature stress probability: ${risks.temperatureStress}%. Extreme temperatures can affect crop growth and yield.`,
      dataSources: ['Weather API', 'ML Model'],
      recommendedActions: [
        'Monitor temperature closely',
        'Provide shade if possible',
        'Increase irrigation during heat',
        'Consider heat-tolerant varieties',
        'Adjust planting/harvest timing'
      ],
      confidence: risks.temperatureStress,
      timestamp: new Date().toISOString(),
      resolved: false,
    });
  }

  return alerts;
}

/**
 * Generate alerts for all farms
 * This is called periodically to check all farms for new alerts
 */
export async function generateAlertsForAllFarms(): Promise<{ farmId: string; alertsGenerated: number }[]> {
  try {
    const farms = await getFarms();
    const results: { farmId: string; alertsGenerated: number }[] = [];

    for (const farm of farms) {
      try {
        // In a real implementation, you would fetch real-time data here
        // For now, this is a placeholder that shows the structure
        // You would call:
        // - Weather API for current/forecast data
        // - Satellite API for NDVI trends
        // - Soil API for soil data
        // - Farm analysis service for risk assessment
        
        const context: AlertGenerationContext = {
          farm,
          // These would be populated from real API calls
          // weatherData: await fetchWeatherData(farm.location),
          // ndviTrend: await fetchNDVITrend(farm.location),
          // soilData: await fetchSoilData(farm.location),
          // farmAnalysis: await analyzeFarm(farm),
        };

        const alerts = await generateAlertsForFarm(context);
        results.push({
          farmId: farm.id,
          alertsGenerated: alerts.length,
        });
      } catch (error) {
        console.error(`Failed to generate alerts for farm ${farm.id}:`, error);
        results.push({
          farmId: farm.id,
          alertsGenerated: 0,
        });
      }
    }

    return results;
  } catch (error) {
    console.error('Failed to generate alerts for all farms:', error);
    return [];
  }
}

/**
 * Generate a single alert for each farm
 * This is called every 5 minutes to generate one alert per farm
 */
export async function generateAndSendScheduledAlerts(): Promise<{
  totalFarms: number;
  alertsGenerated: number;
  errors: number;
  results: Array<{
    farmId: string;
    farmName: string;
    userId: string;
    alertGenerated: boolean;
    error?: string;
  }>;
}> {
  const results: Array<{
    farmId: string;
    farmName: string;
    userId: string;
    alertGenerated: boolean;
    error?: string;
  }> = [];

  let alertsGenerated = 0;
  let errors = 0;

  try {
    // Get all farms with their user information
    let farmsResult;
    try {
      farmsResult = await query(`
        SELECT 
          f.id as farm_id,
          f.name as farm_name,
          f.user_id,
          f.location_lat,
          f.location_lng,
          f.location_polygon,
          f.health_score,
          f.crop,
          f.area,
          u.phone as user_phone
        FROM farms f
        LEFT JOIN users u ON f.user_id = u.id
        ORDER BY f.user_id, f.created_at
      `);
    } catch (dbError: any) {
      // If database doesn't exist, return empty results
      if (dbError?.code === '3D000' || dbError?.code === '42P01' || dbError?.message?.includes('does not exist')) {
        console.warn('[Scheduled Alerts] Database not available');
        return {
          totalFarms: 0,
          alertsGenerated: 0,
          errors: 0,
          results: [],
        };
      }
      throw dbError;
    }

    const farms = farmsResult.rows;
    const totalFarms = farms.length;

    console.log(`[Scheduled Alerts] Processing ${totalFarms} farms for scheduled alerts`);

    for (const farmRow of farms) {
      const farmId = farmRow.farm_id;
      const farmName = farmRow.farm_name;
      const userId = farmRow.user_id;
      const userPhone = farmRow.user_phone;

      try {
        // Create a Farm object from the row
        const farm: Farm = {
          id: farmId,
          name: farmName,
          area: parseFloat(farmRow.area?.toString() || '0'),
          crop: farmRow.crop || '',
          plantingDate: '',
          soilType: 'Unknown',
          location: {
            lat: parseFloat(farmRow.location_lat?.toString() || '0'),
            lng: parseFloat(farmRow.location_lng?.toString() || '0'),
            polygon: farmRow.location_polygon || undefined,
          },
          healthScore: farmRow.health_score || 0,
          lastUpdated: new Date().toISOString(),
        };

        // Generate a single alert for this farm
        // We'll create a simple status alert based on farm health
        const alertSeverity = farm.healthScore < 50 ? 'critical' : farm.healthScore < 70 ? 'warn' : 'info';
        const alertTitle = farm.healthScore < 50 
          ? `Farm Health Alert: ${farmName}`
          : farm.healthScore < 70
          ? `Farm Status Update: ${farmName}`
          : `Farm Monitoring: ${farmName}`;
        
        const alertMessage = farm.healthScore < 50
          ? `Your farm "${farmName}" has a health score of ${farm.healthScore}/100. Immediate attention may be needed.`
          : farm.healthScore < 70
          ? `Your farm "${farmName}" health score is ${farm.healthScore}/100. Monitor conditions closely.`
          : `Your farm "${farmName}" is being monitored. Current health score: ${farm.healthScore}/100.`;

        // Create the alert
        const newAlert = await createAlert({
          farmId: farm.id,
          farmName: farm.name,
          type: 'other',
          severity: alertSeverity,
          title: alertTitle,
          message: alertMessage,
          reasoning: `Scheduled monitoring alert for farm ${farm.name}. Health score: ${farm.healthScore}/100.`,
          dataSources: ['Scheduled Monitoring'],
          recommendedActions: farm.healthScore < 50
            ? ['Inspect farm conditions', 'Check for pests or diseases', 'Review irrigation schedule', 'Contact support if needed']
            : farm.healthScore < 70
            ? ['Monitor farm conditions', 'Check weather forecast', 'Review recent activities']
            : ['Continue current practices', 'Monitor regularly'],
          confidence: 85,
        });

        alertsGenerated++;

        // SMS notifications removed - Twilio service has been removed
        // Alerts are now only available through the app interface

        results.push({
          farmId,
          farmName,
          userId,
          alertGenerated: true,
        });

      } catch (error: any) {
        errors++;
        console.error(`[Scheduled Alerts] Error processing farm ${farmId}:`, error);
        results.push({
          farmId,
          farmName: farmRow.farm_name || 'Unknown',
          userId: userId || 'unknown',
          alertGenerated: false,
          error: error.message || 'Unknown error',
        });
      }
    }

    console.log(`[Scheduled Alerts] Completed: ${alertsGenerated} alerts generated, ${errors} errors`);

    return {
      totalFarms,
      alertsGenerated,
      errors,
      results,
    };
  } catch (error: any) {
    console.error('[Scheduled Alerts] Failed to generate scheduled alerts:', error);
    return {
      totalFarms: 0,
      alertsGenerated: 0,
      errors: 1,
      results: [],
    };
  }
}
