export interface User {
  id: string;
  phone: string;
  name?: string;
  language: string;
  createdAt: string;
}

export interface Farm {
  id: string;
  name: string;
  area: number; // in hectares
  crop: string;
  plantingDate: string;
  soilType: 'Sandy' | 'Loamy' | 'Clay' | 'Unknown';
  location: {
    lat: number;
    lng: number;
    polygon?: [number, number][];
  };
  healthScore: number; // 0-100
  lastUpdated: string;
  region?: string;
}

export interface Alert {
  id: string;
  farmId: string;
  farmName: string;
  type: 'water_stress' | 'pest' | 'disease' | 'nutrient' | 'weather' | 'other';
  severity: 'info' | 'warn' | 'critical';
  title: string;
  message: string;
  reasoning: string;
  dataSources: string[];
  recommendedActions: string[];
  confidence: number; // 0-100
  timestamp: string;
  resolved: boolean;
  resolvedAt?: string;
  resolvedNote?: string;
}

export interface WeatherData {
  date: string;
  temperature: number;
  rainfall: number;
  humidity: number;
  windSpeed: number;
}

export interface SatelliteData {
  date: string;
  ndvi: number; // Normalized Difference Vegetation Index
  moisture: number; // 0-100
  greenness: number; // 0-100
  imageryUrl?: string; // URL to satellite imagery
  tileInfo?: { // Google Earth Engine tile configuration
    url: string;
    bounds: [[number, number], [number, number]];
    zoom: number;
  };
}

export interface MLResult {
  id: string;
  farmId: string;
  imageUrl: string;
  label: string;
  confidence: number;
  boundingBoxes?: {
    x: number;
    y: number;
    width: number;
    height: number;
    label: string;
  }[];
  suggestedActions: string[];
  timestamp: string;
}

export interface Activity {
  id: string;
  farmId: string;
  type: 'irrigation' | 'fertilizer' | 'pesticide' | 'inspection' | 'other';
  amount?: number;
  unit?: string;
  notes?: string;
  photoUrl?: string;
  date: string;
  timestamp: string;
}

export interface ScheduledAction {
  id: string;
  farmId: string;
  type: 'irrigation' | 'inspection' | 'fertilizer' | 'pesticide';
  method?: 'manual' | 'drip' | 'sprinkler';
  scheduledDate: string;
  scheduledTime: string;
  reminderEnabled: boolean;
  smsEnabled: boolean;
  status: 'scheduled' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface HealthMetrics {
  date: string;
  healthScore: number;
  greenness: number;
  moisture: number;
  rainfall: number;
}

// Onboarding flow types
export type IrrigationMethod = "Drip" | "Flood" | "Rainfed";
export type OnboardingStep = 1 | 2 | 3;

export interface WeatherForecast {
  date: string;
  temperature: number;
  rainfall: number;
  humidity: number;
  windSpeed: number;
  heatwaveRisk: boolean;
  et0: number; // Evapotranspiration
}

export interface NDVITrend {
  current: number;
  average: number;
  trend: 'increasing' | 'stable' | 'decreasing';
  healthScore: number; // 0-100
  historicalData: SatelliteData[];
}

export interface FarmAnalysis {
  climateSuitability: {
    score: number; // 0-100
    temperatureSuitable: boolean;
    rainfallAdequate: boolean;
    heatwaveWarning: boolean;
    et0: number;
  };
  waterAvailability: {
    score: number; // 0-100
    irrigationSufficient: boolean;
    droughtRisk: 'low' | 'medium' | 'high';
    waterStressProbability: number; // 0-100
  };
  satelliteSignals: {
    score: number; // 0-100
    ndviHealth: number; // 0-100
    trend: 'healthy' | 'declining' | 'stable';
    historicalPerformance: 'strong' | 'moderate' | 'weak';
  };
  risks: {
    pestProbability: number; // 0-100
    waterStressRisk: number; // 0-100
    temperatureStress: number; // 0-100
    nutrientDeficiencyLikelihood: number; // 0-100
  };
}

export interface CropRequirement {
  idealTempRange: [number, number];
  minRainfall: number;
  irrigationNeeds: IrrigationMethod[];
  ndviRange: [number, number];
  riskFactors: string[];
}

export interface CropRecommendation {
  crop: string;
  suitabilityScore: number; // 0-100
  reasons: string[];
  requirements: CropRequirement;
  matchDetails: {
    climate: number; // 0-100
    water: number; // 0-100
    soil: number; // 0-100
    ndvi: number; // 0-100
  };
  // ML-enhanced fields
  mlScore?: number; // ML-based suitability score (0-100)
  confidence?: number; // Confidence in prediction (0-100)
  predictedYield?: number; // Expected yield in tons
  predictedSustainability?: number; // Expected sustainability score (0-100)
}

export interface FarmOnboardingData {
  // Step 1
  location: {
    lat: number;
    lng: number;
    polygon?: [number, number][];
  };
  // Step 2 (auto-fetched)
  weatherData?: WeatherForecast[];
  ndviTrend?: NDVITrend;
  // Step 3 (farmer answers)
  cropPreference?: string;
  sowingDate?: string;
  irrigationMethod?: IrrigationMethod;
  photoUrl?: string;
  // Step 4
  analysis?: FarmAnalysis;
  // Step 5
  selectedCrop?: string;
  recommendations?: CropRecommendation[];
  // Step 6
  farmName: string;
  area: number;
}

