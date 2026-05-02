import type {
  CropRecommendation,
  CropRequirement,
  FarmAnalysis,
  IrrigationMethod,
  WeatherForecast,
  NDVITrend,
} from '@/types';
import { predictCropSuitability } from '@/backend/services/crop-ml-service';
import { cropRecommendationsAPI } from '@/lib/api/client';

// Crop requirements database
const cropDatabase: Record<string, CropRequirement> = {
  Paddy: {
    idealTempRange: [22, 32],
    minRainfall: 120,
    irrigationNeeds: ['Flood', 'Rainfed'],
    ndviRange: [0.5, 0.9],
    riskFactors: ['water_stress', 'pest'],
  },
  Rice: {
    idealTempRange: [20, 35],
    minRainfall: 100,
    irrigationNeeds: ['Flood', 'Rainfed'],
    ndviRange: [0.5, 0.9],
    riskFactors: ['water_stress', 'pest'],
  },
  Maize: {
    idealTempRange: [18, 32],
    minRainfall: 50,
    soilTypes: ['Loamy', 'Sandy'],
    irrigationNeeds: ['Drip', 'Flood'],
    ndviRange: [0.4, 0.8],
    riskFactors: ['temperature_stress', 'nutrient'],
  },
  Wheat: {
    idealTempRange: [15, 25],
    minRainfall: 30,
    soilTypes: ['Loamy', 'Clay'],
    irrigationNeeds: ['Drip', 'Flood'],
    ndviRange: [0.3, 0.7],
    riskFactors: ['water_stress'],
  },
  Cotton: {
    idealTempRange: [21, 30],
    minRainfall: 50,
    soilTypes: ['Loamy', 'Clay'],
    irrigationNeeds: ['Drip', 'Flood'],
    ndviRange: [0.4, 0.75],
    riskFactors: ['pest', 'water_stress'],
  },
  Groundnut: {
    idealTempRange: [20, 30],
    minRainfall: 40,
    soilTypes: ['Sandy', 'Loamy'],
    irrigationNeeds: ['Drip', 'Rainfed'],
    ndviRange: [0.35, 0.7],
    riskFactors: ['water_stress', 'nutrient'],
  },
  Tomato: {
    idealTempRange: [18, 28],
    minRainfall: 30,
    soilTypes: ['Loamy', 'Sandy'],
    irrigationNeeds: ['Drip'],
    ndviRange: [0.4, 0.8],
    riskFactors: ['pest', 'disease', 'temperature_stress'],
  },
  Corn: {
    idealTempRange: [18, 32],
    minRainfall: 50,
    soilTypes: ['Loamy', 'Sandy'],
    irrigationNeeds: ['Drip', 'Flood'],
    ndviRange: [0.4, 0.8],
    riskFactors: ['temperature_stress', 'nutrient'],
  },
  Millets: {
    idealTempRange: [25, 35],
    minRainfall: 30,
    soilTypes: ['Sandy', 'Loamy'],
    irrigationNeeds: ['Rainfed', 'Drip'],
    ndviRange: [0.3, 0.65],
    riskFactors: ['water_stress'],
  },
  Vegetables: {
    idealTempRange: [15, 30],
    minRainfall: 40,
    soilTypes: ['Loamy', 'Sandy'],
    irrigationNeeds: ['Drip'],
    ndviRange: [0.4, 0.85],
    riskFactors: ['pest', 'disease'],
  },
};

export async function recommendCrops(
  analysis: FarmAnalysis,
  farmerPreference?: string,
  irrigationMethod?: IrrigationMethod,
  weatherData?: WeatherForecast[],
  ndviTrend?: NDVITrend | null
): Promise<CropRecommendation[]> {
  const recommendations: CropRecommendation[] = [];

  // Extract features for ML prediction (enhanced with NDVI)
  const mlFeatures = extractMLFeatures(undefined, weatherData, ndviTrend);
  let mlPredictions: Map<string, { suitabilityScore: number; predictedYield?: number; predictedSustainability?: number; confidence: number }> = new Map();
  let datasetRecommendations: Map<string, { score: number; reasons: string[]; matchCount: number }> = new Map();

  // Get ML predictions if features are available
  if (mlFeatures) {
    try {
      const mlResults = await predictCropSuitability(
        mlFeatures.soilPH,
        mlFeatures.soilMoisture,
        mlFeatures.temperature,
        mlFeatures.rainfall
      );

      // Create a map for quick lookup
      for (const result of mlResults) {
        mlPredictions.set(result.crop, {
          suitabilityScore: result.suitabilityScore,
          predictedYield: result.predictedYield,
          predictedSustainability: result.predictedSustainability,
          confidence: result.confidence,
        });
      }
    } catch (error) {
      console.warn('ML prediction failed, using rule-based only:', error);
    }

    // Get CSV dataset-based recommendations (integrated)
    try {
      // Calculate temperature range from weather data
      let tempMin: number | undefined;
      let tempMax: number | undefined;
      if (weatherData && weatherData.length > 0) {
        const temps = weatherData.map(w => w.temperature);
        tempMin = Math.min(...temps);
        tempMax = Math.max(...temps);
      }

      const datasetResults = await cropRecommendationsAPI.getRecommendations({
        ph: mlFeatures.soilPH,
        soilMoisture: mlFeatures.soilMoisture,
        tempMin,
        tempMax,
        precipitation: mlFeatures.rainfall,
      });

      // Create a map for quick lookup (normalize crop names)
      const cropNameMap: Record<string, string> = {
        'rice': 'Rice',
        'paddy': 'Paddy',
        'maize': 'Maize',
        'corn': 'Corn',
        'wheat': 'Wheat',
        'cotton': 'Cotton',
        'groundnut': 'Groundnut',
        'tomato': 'Tomato',
        'millets': 'Millets',
        'vegetables': 'Vegetables',
      };

      for (const result of datasetResults) {
        // Normalize crop name to match our database
        const normalizedCrop = cropNameMap[result.crop.toLowerCase()] || result.crop;
        
        // Only add if it's in our crop database
        if (cropDatabase[normalizedCrop]) {
          datasetRecommendations.set(normalizedCrop, {
            score: result.score,
            reasons: result.reasons,
            matchCount: result.matchCount,
          });
        }
      }
    } catch (error) {
      console.warn('Dataset-based recommendations failed, continuing without them:', error);
    }
  }

  // Calculate suitability for each crop
  for (const [crop, requirements] of Object.entries(cropDatabase)) {
    const recommendation = calculateCropSuitability(
      crop,
      requirements,
      analysis,
      farmerPreference,
      irrigationMethod,
      weatherData,
      mlPredictions.get(crop),
      datasetRecommendations.get(crop)
    );
    recommendations.push(recommendation);
  }

  // Sort by suitability score (highest first)
  recommendations.sort((a, b) => b.suitabilityScore - a.suitabilityScore);

  // Return top 5 recommendations
  return recommendations.slice(0, 5);
}

/**
 * Extract features for ML prediction from available data
 * Enhanced to estimate soil properties from weather and NDVI data
 */
function extractMLFeatures(
  soilData?: SoilData,
  weatherData?: WeatherForecast[],
  ndviTrend?: NDVITrend | null
): { soilPH: number; soilMoisture: number; temperature: number; rainfall: number } | null {
  // Estimate soil pH from soil type (default values)
  let soilPH = 6.5; // Neutral default
  if (soilData) {
    // Estimate pH based on soil type (rough estimates)
    switch (soilData.type) {
      case 'Sandy':
        soilPH = 6.0;
        break;
      case 'Loamy':
        soilPH = 6.5;
        break;
      case 'Clay':
        soilPH = 7.0;
        break;
      default:
        soilPH = 6.5;
    }
  } else {
    // Estimate pH from rainfall patterns (more rainfall = slightly acidic)
    if (weatherData && weatherData.length > 0) {
      const totalRainfall = weatherData.reduce((sum, w) => sum + w.rainfall, 0);
      // High rainfall areas tend to have slightly acidic soil
      soilPH = 6.5 - Math.min(0.5, totalRainfall / 200); // Range: 6.0-6.5
    }
  }

  // Convert soil moisture level to numeric (0-100)
  let soilMoisture = 50; // Default moderate
  if (soilData) {
    switch (soilData.moistureLevel) {
      case 'Dry':
        soilMoisture = 20;
        break;
      case 'Moist':
        soilMoisture = 50;
        break;
      case 'Wet':
        soilMoisture = 80;
        break;
    }
  } else {
    // Estimate soil moisture from recent rainfall and NDVI
    if (weatherData && weatherData.length > 0) {
      const recentRainfall = weatherData.slice(0, 3).reduce((sum, w) => sum + w.rainfall, 0);
      const avgHumidity = weatherData.reduce((sum, w) => sum + w.humidity, 0) / weatherData.length;
      
      // Base moisture from recent rainfall
      soilMoisture = Math.min(90, 30 + (recentRainfall * 2) + (avgHumidity * 0.3));
      
      // Adjust based on NDVI (higher NDVI suggests better soil moisture retention)
      if (ndviTrend) {
        const ndviFactor = (ndviTrend.current - 0.3) * 50; // Scale NDVI 0.3-0.9 to 0-30
        soilMoisture = Math.min(90, soilMoisture + ndviFactor);
      }
    }
  }

  // Calculate average temperature and total rainfall from weather data
  let temperature = 25; // Default
  let rainfall = 100; // Default mm

  if (weatherData && weatherData.length > 0) {
    temperature = weatherData.reduce((sum, w) => sum + w.temperature, 0) / weatherData.length;
    rainfall = weatherData.reduce((sum, w) => sum + w.rainfall, 0);
  }

  return { soilPH, soilMoisture, temperature, rainfall };
}

function calculateCropSuitability(
  crop: string,
  requirements: CropRequirement,
  analysis: FarmAnalysis,
  farmerPreference?: string,
  irrigationMethod?: IrrigationMethod,
  weatherData?: WeatherForecast[],
  mlPrediction?: { suitabilityScore: number; predictedYield?: number; predictedSustainability?: number; confidence: number },
  datasetMatch?: { score: number; reasons: string[]; matchCount: number }
): CropRecommendation {
  const { climateSuitability, waterAvailability, satelliteSignals, risks } = analysis;

  // Climate match - calculate temperature from weather data if available
  const avgTemp = weatherData && weatherData.length > 0
    ? weatherData.reduce((sum, w) => sum + w.temperature, 0) / weatherData.length
    : 28; // Default
  const tempMatch =
    avgTemp >= requirements.idealTempRange[0] && avgTemp <= requirements.idealTempRange[1]
      ? 100
      : avgTemp < requirements.idealTempRange[0]
        ? ((avgTemp / requirements.idealTempRange[0]) * 100)
        : ((requirements.idealTempRange[1] / avgTemp) * 100);
  const climateScore = Math.min(100, (climateSuitability.score * 0.7 + tempMatch * 0.3));

  // Soil match - estimate from weather and NDVI data
  let soilScore = 70; // Default moderate score
  
  // Improve soil score estimation based on available data
  if (weatherData && weatherData.length > 0) {
    const totalRainfall = weatherData.reduce((sum, w) => sum + w.rainfall, 0);
    const avgTemp = weatherData.reduce((sum, w) => sum + w.temperature, 0) / weatherData.length;
    
    // Estimate soil quality from rainfall patterns (consistent rainfall = better soil)
    const rainfallConsistency = weatherData.filter(w => w.rainfall > 0).length / weatherData.length;
    const soilQualityFactor = Math.min(20, rainfallConsistency * 20 + (totalRainfall > 50 ? 10 : 0));
    
    // Temperature affects soil activity (moderate temps = better)
    const tempFactor = avgTemp >= 20 && avgTemp <= 30 ? 10 : 0;
    
    soilScore = Math.min(95, 60 + soilQualityFactor + tempFactor);
  }
  
  // Adjust based on NDVI (higher NDVI suggests better soil health)
  if (satelliteSignals.ndviHealth > 70) {
    soilScore = Math.min(95, soilScore + 10);
  } else if (satelliteSignals.ndviHealth < 40) {
    soilScore = Math.max(50, soilScore - 15);
  }

  // Water match
  const irrigationMatch =
    irrigationMethod && requirements.irrigationNeeds.includes(irrigationMethod) ? 100 : 70;
  const waterScore = Math.min(100, (waterAvailability.score * 0.7 + irrigationMatch * 0.3));

  // NDVI match
  const ndviMatch =
    satelliteSignals.ndviHealth >= requirements.ndviRange[0] * 100 &&
    satelliteSignals.ndviHealth <= requirements.ndviRange[1] * 100
      ? 100
      : 70;
  const ndviScore = Math.min(100, (satelliteSignals.score * 0.7 + ndviMatch * 0.3));

  // Risk adjustment
  let riskPenalty = 0;
  for (const riskFactor of requirements.riskFactors) {
    if (riskFactor === 'water_stress' && risks.waterStressRisk > 50) riskPenalty += 10;
    if (riskFactor === 'pest' && risks.pestProbability > 60) riskPenalty += 10;
    if (riskFactor === 'temperature_stress' && risks.temperatureStress > 50) riskPenalty += 10;
    if (riskFactor === 'nutrient' && risks.nutrientDeficiencyLikelihood > 50) riskPenalty += 10;
  }

  // Overall suitability score (rule-based) - enhanced with soil score
  const ruleBasedScore = Math.max(
    0,
    Math.min(
      100,
      (climateScore * 0.35 + waterScore * 0.30 + soilScore * 0.20 + ndviScore * 0.15) - riskPenalty
    )
  );

  // Combine ML prediction, dataset match, and rule-based score
  let finalScore = ruleBasedScore;
  let mlScore: number | undefined;
  let confidence: number | undefined;
  let predictedYield: number | undefined;
  let predictedSustainability: number | undefined;
  let datasetScore: number | undefined;

  // Get dataset-based score if available
  if (datasetMatch) {
    datasetScore = datasetMatch.score;
  }

  // Combine all three scoring methods with weighted average
  if (mlPrediction && datasetMatch) {
    // All three sources available: 40% ML, 30% Dataset, 30% Rule-based
    mlScore = mlPrediction.suitabilityScore;
    confidence = mlPrediction.confidence;
    predictedYield = mlPrediction.predictedYield;
    predictedSustainability = mlPrediction.predictedSustainability;
    datasetScore = datasetMatch.score;
    
    finalScore = (mlScore * 0.4) + (datasetScore * 0.3) + (ruleBasedScore * 0.3);
  } else if (mlPrediction) {
    // ML + Rule-based: 60% ML, 40% rule-based
    mlScore = mlPrediction.suitabilityScore;
    confidence = mlPrediction.confidence;
    predictedYield = mlPrediction.predictedYield;
    predictedSustainability = mlPrediction.predictedSustainability;
    
    finalScore = (mlScore * 0.6) + (ruleBasedScore * 0.4);
  } else if (datasetMatch) {
    // Dataset + Rule-based: 50% Dataset, 50% rule-based
    datasetScore = datasetMatch.score;
    finalScore = (datasetScore * 0.5) + (ruleBasedScore * 0.5);
  }

  // Bonus for farmer preference
  finalScore = farmerPreference === crop ? Math.min(100, finalScore + 10) : finalScore;

  // Generate reasons
  const reasons = generateReasons(crop, requirements, analysis, climateScore, soilScore, waterScore, ndviScore);

  // Add dataset-based reasons if available
  if (datasetMatch && datasetMatch.reasons.length > 0) {
    // Add top dataset reasons (limit to 2-3 most relevant)
    const topDatasetReasons = datasetMatch.reasons.slice(0, 2);
    reasons.push(...topDatasetReasons);
    if (datasetMatch.matchCount > 0) {
      reasons.push(`Validated by ${datasetMatch.matchCount} similar cases in historical data`);
    }
  }

  // Add ML-based reasons if available
  if (mlPrediction && predictedYield) {
    reasons.push(`Predicted yield: ${predictedYield.toFixed(2)} tons (based on ${mlPrediction.confidence}% confidence)`);
  }
  if (mlPrediction && predictedSustainability) {
    reasons.push(`Expected sustainability score: ${predictedSustainability.toFixed(0)}/100`);
  }

  return {
    crop,
    suitabilityScore: Math.round(finalScore),
    reasons,
    requirements,
    matchDetails: {
      climate: Math.round(climateScore),
      water: Math.round(waterScore),
      soil: Math.round(soilScore),
      ndvi: Math.round(ndviScore),
    },
    mlScore: mlScore ? Math.round(mlScore) : undefined,
    confidence: confidence ? Math.round(confidence) : undefined,
    predictedYield,
    predictedSustainability: predictedSustainability ? Math.round(predictedSustainability) : undefined,
  };
}

function generateReasons(
  crop: string,
  requirements: CropRequirement,
  analysis: FarmAnalysis,
  climateScore: number,
  soilScore: number,
  waterScore: number,
  ndviScore: number
): string[] {
  const reasons: string[] = [];

  // Climate reasons
  if (climateScore >= 80) {
    reasons.push(`Temperature ${requirements.idealTempRange[0]}-${requirements.idealTempRange[1]}°C ideal for next 7-15 days`);
  } else if (climateScore >= 60) {
    reasons.push(`Temperature conditions are acceptable for ${crop}`);
  }
  
  if (analysis.climateSuitability.rainfallAdequate) {
    reasons.push(`Adequate rainfall forecast (${requirements.minRainfall}mm+ expected)`);
  } else {
    reasons.push(`Rainfall may be below optimal; consider irrigation planning`);
  }

  // Soil reasons
  if (soilScore >= 75) {
    reasons.push(`Soil conditions are favorable based on weather patterns`);
  } else if (soilScore < 60) {
    reasons.push(`Soil may need improvement; consider soil testing`);
  }

  // Water reasons
  if (waterScore >= 75) {
    reasons.push(`Good water availability with ${requirements.irrigationNeeds.join(' or ')} irrigation`);
  } else if (waterScore < 60) {
    reasons.push(`Water availability is a concern; ${analysis.waterAvailability.droughtRisk} drought risk`);
  }

  // NDVI reasons
  if (ndviScore >= 75) {
    reasons.push(`NDVI trend from previous cycles is ${analysis.satelliteSignals.historicalPerformance}`);
  } else if (ndviScore < 50) {
    reasons.push(`Previous crop health was ${analysis.satelliteSignals.trend}; monitor closely`);
  }

  // Risk reasons
  if (analysis.risks.pestProbability < 40) {
    reasons.push(`Low pest risk this season`);
  } else if (analysis.risks.pestProbability > 60) {
    reasons.push(`Higher pest risk detected; plan preventive measures`);
  }
  
  if (analysis.risks.waterStressRisk < 30) {
    reasons.push(`Low water stress probability`);
  } else if (analysis.risks.waterStressRisk > 50) {
    reasons.push(`Water stress risk is ${analysis.waterAvailability.droughtRisk}; irrigation planning critical`);
  }

  // Temperature stress
  if (analysis.risks.temperatureStress < 30) {
    reasons.push(`Temperature conditions are stable`);
  } else if (analysis.risks.temperatureStress > 60) {
    reasons.push(`Temperature stress risk is high; consider heat-tolerant varieties`);
  }

  // Default reason if none generated
  if (reasons.length === 0) {
    reasons.push(`Moderate suitability based on current conditions`);
  }

  return reasons;
}
