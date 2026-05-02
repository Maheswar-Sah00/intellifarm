/**
 * ML-based crop recommendation service
 * 
 * Loads trained model from JSON and provides predictions for crop suitability,
 * yield, and sustainability based on soil and weather conditions.
 * 
 * Works in both client and server environments.
 */

// Model data cache
let modelDataCache: ModelData | null = null;
let modelLoadPromise: Promise<ModelData | null> | null = null;

export interface CropSuitability {
  crop: string;
  suitabilityScore: number; // 0-100
  predictedYield?: number;
  predictedSustainability?: number;
  confidence: number; // 0-100
}

interface ModelData {
  version: string;
  feature_names: string[];
  crop_names: string[];
  scaler: {
    mean: number[];
    scale: number[];
  };
  suitability_model: {
    feature_importances: number[];
    n_estimators: number;
    max_depth: number;
    r2_score: number;
    rmse: number;
  };
  crop_statistics: Record<string, {
    mean_yield: number;
    std_yield: number;
    mean_sustainability: number;
    std_sustainability: number;
    mean_suitability: number;
    std_suitability: number;
    optimal_conditions: {
      soil_ph: { mean: number; std: number };
      soil_moisture: { mean: number; std: number };
      temperature: { mean: number; std: number };
      rainfall: { mean: number; std: number };
    };
    sample_count: number;
  }>;
  model_type: string;
}

/**
 * Load model data from JSON file
 * Works in both Node.js (server) and browser (client) environments
 */
async function loadModel(): Promise<ModelData | null> {
  // Return cached model if available
  if (modelDataCache) {
    return modelDataCache;
  }

  // If already loading, return the existing promise
  if (modelLoadPromise) {
    return modelLoadPromise;
  }

  // Start loading
  modelLoadPromise = (async () => {
    try {
      let modelData: ModelData;

      // Check if we're in Node.js environment (server-side)
      if (typeof window === 'undefined') {
        // Server-side: use require with eval to avoid webpack bundling
        try {
          // Use Function constructor to prevent webpack from bundling fs
          const requireFunc = new Function('moduleName', 'return require(moduleName)');
          const fs = requireFunc('fs');
          const path = requireFunc('path');
          const modelPath = path.join(process.cwd(), 'backend', 'models', 'crop-recommendation-model.json');
          
          if (!fs.existsSync(modelPath)) {
            console.warn('Crop recommendation model not found at:', modelPath);
            return null;
          }

          const fileContent = fs.readFileSync(modelPath, 'utf-8');
          modelData = JSON.parse(fileContent) as ModelData;
        } catch (error) {
          console.warn('Failed to load model server-side:', error);
          return null;
        }
      } else {
        // Client-side: use fetch with timeout
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
          
          const response = await fetch('/api/models/crop-recommendation', {
            signal: controller.signal
          });
          clearTimeout(timeoutId);
          
          if (!response.ok) {
            console.warn('Crop recommendation model not available');
            return null;
          }
          modelData = await response.json() as ModelData;
        } catch (error) {
          if (error instanceof Error && error.name === 'AbortError') {
            console.warn('Model loading timeout, using rule-based recommendations only');
          } else {
            console.warn('Failed to load model from API:', error);
          }
          return null;
        }
      }

      modelDataCache = modelData;
      return modelData;
    } catch (error) {
      console.error('Error loading crop recommendation model:', error);
      return null;
    } finally {
      modelLoadPromise = null;
    }
  })();

  return modelLoadPromise;
}

/**
 * Synchronous version for backward compatibility (server-side only)
 */
function loadModelSync(): ModelData | null {
  if (modelDataCache) {
    return modelDataCache;
  }

  // Only works server-side
  if (typeof window !== 'undefined') {
    return null;
  }

  try {
    // Use Function constructor to prevent webpack from bundling fs
    const requireFunc = new Function('moduleName', 'return require(moduleName)');
    const fs = requireFunc('fs');
    const path = requireFunc('path');
    const modelPath = path.join(process.cwd(), 'backend', 'models', 'crop-recommendation-model.json');
    
    if (!fs.existsSync(modelPath)) {
      return null;
    }

    const fileContent = fs.readFileSync(modelPath, 'utf-8');
    modelDataCache = JSON.parse(fileContent) as ModelData;
    return modelDataCache;
  } catch (error) {
    // fs not available (client-side) - this is expected
    return null;
  }
}

/**
 * Normalize features using the trained scaler
 */
function normalizeFeatures(
  features: number[],
  scaler: { mean: number[]; scale: number[] }
): number[] {
  return features.map((val, idx) => {
    const mean = scaler.mean[idx];
    const scale = scaler.scale[idx];
    return (val - mean) / scale;
  });
}

/**
 * Calculate similarity score between input conditions and optimal conditions for a crop
 */
function calculateSimilarity(
  input: { soilPH: number; soilMoisture: number; temperature: number; rainfall: number },
  optimal: {
    soil_ph: { mean: number; std: number };
    soil_moisture: { mean: number; std: number };
    temperature: { mean: number; std: number };
    rainfall: { mean: number; std: number };
  }
): number {
  // Calculate normalized distance for each feature
  const phDiff = Math.abs(input.soilPH - optimal.soil_ph.mean) / (optimal.soil_ph.std || 1);
  const moistureDiff = Math.abs(input.soilMoisture - optimal.soil_moisture.mean) / (optimal.soil_moisture.std || 1);
  const tempDiff = Math.abs(input.temperature - optimal.temperature.mean) / (optimal.temperature.std || 1);
  const rainfallDiff = Math.abs(input.rainfall - optimal.rainfall.mean) / (optimal.rainfall.std || 1);

  // Weighted average (lower distance = higher similarity)
  const avgDistance = (phDiff * 0.25 + moistureDiff * 0.25 + tempDiff * 0.3 + rainfallDiff * 0.2);
  
  // Convert to similarity score (0-100, higher is better)
  // Using exponential decay: similarity = 100 * exp(-distance/2)
  const similarity = 100 * Math.exp(-avgDistance / 2);
  return Math.max(0, Math.min(100, similarity));
}

/**
 * Predict crop suitability scores using similarity-based approach
 */
export async function predictCropSuitability(
  soilPH: number,
  soilMoisture: number,
  temperature: number,
  rainfall: number
): Promise<CropSuitability[]> {
  const model = await loadModel();
  
  if (!model) {
    // Fallback: return empty array if model not available
    return [];
  }

  const input = { soilPH, soilMoisture, temperature, rainfall };
  const results: CropSuitability[] = [];

  // Calculate suitability for each crop
  for (const crop of model.crop_names) {
    const stats = model.crop_statistics[crop];
    if (!stats) continue;

    // Calculate similarity to optimal conditions
    const similarity = calculateSimilarity(input, stats.optimal_conditions);

    // Base suitability score from similarity
    // Combine with historical performance (mean suitability)
    const baseScore = similarity * 0.6 + stats.mean_suitability * 0.4;

    // Predict yield (using mean and similarity adjustment)
    const yieldVariation = similarity / 100; // How close to optimal
    const predictedYield = stats.mean_yield * (0.8 + yieldVariation * 0.4); // ±20% variation

    // Predict sustainability (using mean and similarity adjustment)
    const predictedSustainability = stats.mean_sustainability * (0.9 + yieldVariation * 0.2);

    // Calculate confidence based on:
    // 1. Sample count (more samples = higher confidence)
    // 2. How close input is to optimal conditions
    const sampleConfidence = Math.min(100, (stats.sample_count / 100) * 50); // Max 50 from samples
    const conditionConfidence = similarity; // Max 50 from conditions
    const confidence = Math.min(100, sampleConfidence + conditionConfidence);

    results.push({
      crop,
      suitabilityScore: Math.round(Math.max(0, Math.min(100, baseScore))),
      predictedYield: Math.round(predictedYield * 100) / 100,
      predictedSustainability: Math.round(predictedSustainability * 100) / 100,
      confidence: Math.round(confidence),
    });
  }

  // Sort by suitability score (highest first)
  results.sort((a, b) => b.suitabilityScore - a.suitabilityScore);

  return results;
}

/**
 * Predict yield for a specific crop
 */
export async function predictYield(
  crop: string,
  soilPH: number,
  soilMoisture: number,
  temperature: number,
  rainfall: number
): Promise<number | null> {
  const model = await loadModel();
  if (!model) return null;

  const stats = model.crop_statistics[crop];
  if (!stats) return null;

  const input = { soilPH, soilMoisture, temperature, rainfall };
  const similarity = calculateSimilarity(input, stats.optimal_conditions);
  const yieldVariation = similarity / 100;
  const predictedYield = stats.mean_yield * (0.8 + yieldVariation * 0.4);

  return Math.round(predictedYield * 100) / 100;
}

/**
 * Predict sustainability score for a specific crop
 */
export async function predictSustainability(
  crop: string,
  soilPH: number,
  soilMoisture: number,
  temperature: number,
  rainfall: number
): Promise<number | null> {
  const model = await loadModel();
  if (!model) return null;

  const stats = model.crop_statistics[crop];
  if (!stats) return null;

  const input = { soilPH, soilMoisture, temperature, rainfall };
  const similarity = calculateSimilarity(input, stats.optimal_conditions);
  const yieldVariation = similarity / 100;
  const predictedSustainability = stats.mean_sustainability * (0.9 + yieldVariation * 0.2);

  return Math.round(predictedSustainability * 100) / 100;
}

/**
 * Get confidence score for a prediction
 */
export async function getConfidenceScore(
  soilPH: number,
  soilMoisture: number,
  temperature: number,
  rainfall: number,
  crop?: string
): Promise<number> {
  const model = await loadModel();
  if (!model) return 50; // Default confidence if model unavailable

  if (crop) {
    const stats = model.crop_statistics[crop];
    if (!stats) return 50;

    const input = { soilPH, soilMoisture, temperature, rainfall };
    const similarity = calculateSimilarity(input, stats.optimal_conditions);
    const sampleConfidence = Math.min(100, (stats.sample_count / 100) * 50);
    return Math.min(100, sampleConfidence + similarity);
  }

  // Overall confidence (average across all crops)
  let totalConfidence = 0;
  let count = 0;
  for (const cropName of model.crop_names) {
    const stats = model.crop_statistics[cropName];
    if (!stats) continue;

    const input = { soilPH, soilMoisture, temperature, rainfall };
    const similarity = calculateSimilarity(input, stats.optimal_conditions);
    const sampleConfidence = Math.min(100, (stats.sample_count / 100) * 50);
    totalConfidence += Math.min(100, sampleConfidence + similarity);
    count++;
  }

  return count > 0 ? Math.round(totalConfidence / count) : 50;
}

/**
 * Check if model is available (synchronous, server-side only)
 */
export function isModelAvailable(): boolean {
  return loadModelSync() !== null;
}
