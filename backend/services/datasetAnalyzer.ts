import fs from 'fs';
import path from 'path';

export interface MarketInsight {
  product: string;
  avgPrice: number;
  avgDemand: number;
  avgSupply: number;
  avgCompetitorPrice: number;
  seasonalFactor: Record<string, number>;
  weatherImpact: number;
  consumerTrend: number;
  priceRange: { min: number; max: number };
  recommendation: string;
}

export interface FarmerInsight {
  crop: string;
  avgYield: number;
  optimalSoilPH: { min: number; max: number; avg: number };
  optimalMoisture: { min: number; max: number; avg: number };
  optimalTemperature: { min: number; max: number; avg: number };
  optimalRainfall: { min: number; max: number; avg: number };
  avgFertilizerUsage: number;
  avgPesticideUsage: number;
  avgSustainabilityScore: number;
  recommendations: string[];
}

export interface MarketPriceData {
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string;
  arrivalDate: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
}

export interface CommodityPriceInsight {
  commodity: string;
  avgModalPrice: number;
  priceRange: { min: number; max: number };
  states: string[];
  districts: string[];
  markets: string[];
  varieties: string[];
  totalRecords: number;
  recommendation: string;
}

export interface CropRecommendationData {
  soilColor: string;
  ph: number;
  k: number;
  p: number;
  n: number;
  zn: number;
  s: number;
  qv2m: {
    winter: number;
    spring: number;
    summer: number;
    autumn: number;
  };
  temperature: {
    max: { winter: number; spring: number; summer: number; autumn: number };
    min: { winter: number; spring: number; summer: number; autumn: number };
  };
  precipitation: {
    winter: number;
    spring: number;
    summer: number;
    autumn: number;
  };
  windSpeed: number;
  soilWetness: number;
  cloudAmount: number;
  windRange: number;
  pressure: number;
  recommendedCrop: string;
}

export interface CropRecommendationResult {
  crop: string;
  confidence: number; // 0-100
  matchScore: number; // 0-100
  soilMatch: number; // 0-100
  weatherMatch: number; // 0-100
  reasons: string[];
  optimalConditions: {
    ph: { min: number; max: number; optimal: number };
    k: { min: number; max: number; optimal: number };
    p: { min: number; max: number; optimal: number };
    temperature: { min: number; max: number; optimal: number };
    precipitation: { min: number; max: number; optimal: number };
  };
}

export class DatasetAnalyzer {
  private marketDataPath: string;
  private farmerDataPath: string;
  private marketPriceDataPath: string;
  private cropRecommendationPath: string;
  private marketCache: MarketInsight[] | null = null;
  private farmerCache: Record<string, FarmerInsight> | null = null;
  private marketPriceCache: MarketPriceData[] | null = null;
  private cropRecommendationCache: CropRecommendationData[] | null = null;

  constructor() {
    this.marketDataPath = path.join(process.cwd(), 'market_researcher_dataset.csv');
    this.farmerDataPath = path.join(process.cwd(), 'farmer_advisor_dataset.csv');
    this.marketPriceDataPath = path.join(process.cwd(), 'csv.csv');
    this.cropRecommendationPath = path.join(process.cwd(), 'Crop Recommendation using Soil Properties and Weather Prediction.csv');
  }

  // Parse CSV and return structured data
  private parseCSV(filePath: string): any[] {
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      const lines = content.split('\n').filter(line => line.trim());
      if (lines.length < 2) return [];

      const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
      const data: any[] = [];

      for (let i = 1; i < lines.length; i++) {
        // Handle CSV with quoted values
        const values: string[] = [];
        let currentValue = '';
        let inQuotes = false;
        
        for (let j = 0; j < lines[i].length; j++) {
          const char = lines[i][j];
          if (char === '"') {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            values.push(currentValue.trim());
            currentValue = '';
          } else {
            currentValue += char;
          }
        }
        values.push(currentValue.trim()); // Add last value

        const row: any = {};
        headers.forEach((header, index) => {
          let value = (values[index] || '').replace(/^"|"$/g, '');
          // Try to parse as number, otherwise keep as string
          const numValue = parseFloat(value);
          row[header] = isNaN(numValue) ? value : numValue;
        });
        data.push(row);
      }

      return data;
    } catch (error) {
      console.error(`Error parsing CSV ${filePath}:`, error);
      return [];
    }
  }

  // Analyze market dataset
  async getMarketInsights(product?: string): Promise<MarketInsight[]> {
    if (this.marketCache && !product) {
      return this.marketCache;
    }

    const data = this.parseCSV(this.marketDataPath);
    if (data.length === 0) return [];

    const productMap = new Map<string, any[]>();
    
    // Group by product
    data.forEach(row => {
      const prod = row.Product || row.product || '';
      if (prod) {
        if (!productMap.has(prod)) {
          productMap.set(prod, []);
        }
        productMap.get(prod)!.push(row);
      }
    });

    const insights: MarketInsight[] = [];

    productMap.forEach((rows, prod) => {
      if (product && product.toLowerCase() !== prod.toLowerCase()) return;

      const prices = rows.map(r => r.Market_Price_per_ton || r.Market_Price || 0).filter(p => p > 0);
      const demands = rows.map(r => r.Demand_Index || r.Demand || 0).filter(d => d > 0);
      const supplies = rows.map(r => r.Supply_Index || r.Supply || 0).filter(s => s > 0);
      const competitorPrices = rows.map(r => r.Competitor_Price_per_ton || r.Competitor_Price || 0).filter(cp => cp > 0);
      const weatherImpacts = rows.map(r => r.Weather_Impact_Score || r.Weather_Impact || 0).filter(w => w >= 0);
      const consumerTrends = rows.map(r => r.Consumer_Trend_Index || r.Consumer_Trend || 0).filter(ct => ct >= 0);
      
      // Calculate seasonal factors
      const seasonalMap = new Map<string, number[]>();
      rows.forEach(r => {
        const season = r.Seasonal_Factor || 'Medium';
        if (!seasonalMap.has(season)) {
          seasonalMap.set(season, []);
        }
        seasonalMap.get(season)!.push(r.Market_Price_per_ton || 0);
      });

      const seasonalFactor: Record<string, number> = {};
      seasonalMap.forEach((prices, season) => {
        seasonalFactor[season] = prices.reduce((a, b) => a + b, 0) / prices.length;
      });

      insights.push({
        product: prod,
        avgPrice: prices.reduce((a, b) => a + b, 0) / prices.length,
        avgDemand: demands.reduce((a, b) => a + b, 0) / demands.length,
        avgSupply: supplies.reduce((a, b) => a + b, 0) / supplies.length,
        avgCompetitorPrice: competitorPrices.reduce((a, b) => a + b, 0) / competitorPrices.length,
        seasonalFactor,
        weatherImpact: weatherImpacts.reduce((a, b) => a + b, 0) / weatherImpacts.length,
        consumerTrend: consumerTrends.reduce((a, b) => a + b, 0) / consumerTrends.length,
        priceRange: {
          min: Math.min(...prices),
          max: Math.max(...prices),
        },
        recommendation: this.generateMarketRecommendation(prod, demands, supplies, prices),
      });
    });

    if (!product) {
      this.marketCache = insights;
    }

    return insights;
  }

  // Analyze farmer/agriculture dataset
  async getFarmerInsights(crop?: string): Promise<Record<string, FarmerInsight> | FarmerInsight | null> {
    if (this.farmerCache && !crop) {
      return crop ? this.farmerCache[crop] || null : this.farmerCache;
    }

    const data = this.parseCSV(this.farmerDataPath);
    if (data.length === 0) return crop ? null : {};

    const cropMap = new Map<string, any[]>();
    
    // Group by crop
    data.forEach(row => {
      const cropType = row.Crop_Type || row.crop || '';
      if (cropType) {
        if (!cropMap.has(cropType)) {
          cropMap.set(cropType, []);
        }
        cropMap.get(cropType)!.push(row);
      }
    });

    const insights: Record<string, FarmerInsight> = {};

    cropMap.forEach((rows, cropType) => {
      if (crop && crop.toLowerCase() !== cropType.toLowerCase()) return;

      const phValues = rows.map(r => r.Soil_pH || 0).filter(p => p > 0);
      const moistureValues = rows.map(r => r.Soil_Moisture || 0).filter(m => m >= 0);
      const temps = rows.map(r => r.Temperature_C || 0).filter(t => t > 0);
      const rainfalls = rows.map(r => r.Rainfall_mm || 0).filter(r => r >= 0);
      const yields = rows.map(r => r.Crop_Yield_ton || 0).filter(y => y > 0);
      const fertilizers = rows.map(r => r.Fertilizer_Usage_kg || 0).filter(f => f >= 0);
      const pesticides = rows.map(r => r.Pesticide_Usage_kg || 0).filter(p => p >= 0);
      const sustainability = rows.map(r => r.Sustainability_Score || 0).filter(s => s >= 0);

      insights[cropType] = {
        crop: cropType,
        avgYield: yields.reduce((a, b) => a + b, 0) / yields.length,
        optimalSoilPH: {
          min: Math.min(...phValues),
          max: Math.max(...phValues),
          avg: phValues.reduce((a, b) => a + b, 0) / phValues.length,
        },
        optimalMoisture: {
          min: Math.min(...moistureValues),
          max: Math.max(...moistureValues),
          avg: moistureValues.reduce((a, b) => a + b, 0) / moistureValues.length,
        },
        optimalTemperature: {
          min: Math.min(...temps),
          max: Math.max(...temps),
          avg: temps.reduce((a, b) => a + b, 0) / temps.length,
        },
        optimalRainfall: {
          min: Math.min(...rainfalls),
          max: Math.max(...rainfalls),
          avg: rainfalls.reduce((a, b) => a + b, 0) / rainfalls.length,
        },
        avgFertilizerUsage: fertilizers.reduce((a, b) => a + b, 0) / fertilizers.length,
        avgPesticideUsage: pesticides.reduce((a, b) => a + b, 0) / pesticides.length,
        avgSustainabilityScore: sustainability.reduce((a, b) => a + b, 0) / sustainability.length,
        recommendations: this.generateFarmerRecommendations(cropType, rows),
      };
    });

    if (!crop) {
      this.farmerCache = insights;
    }

    return crop ? insights[crop] || null : insights;
  }

  private generateMarketRecommendation(
    product: string,
    demands: number[],
    supplies: number[],
    prices: number[]
  ): string {
    const avgDemand = demands.reduce((a, b) => a + b, 0) / demands.length;
    const avgSupply = supplies.reduce((a, b) => a + b, 0) / supplies.length;
    const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;

    if (avgDemand > avgSupply * 1.2) {
      return `High demand detected for ${product}. Consider increasing production. Current average price: ${avgPrice.toFixed(2)} per ton.`;
    } else if (avgSupply > avgDemand * 1.2) {
      return `Supply exceeds demand for ${product}. Consider diversifying or focusing on quality. Average price: ${avgPrice.toFixed(2)} per ton.`;
    } else {
      return `Balanced market for ${product}. Stable pricing expected. Average price: ${avgPrice.toFixed(2)} per ton.`;
    }
  }

  private generateFarmerRecommendations(crop: string, rows: any[]): string[] {
    const recommendations: string[] = [];
    
    const highYieldRows = rows.filter(r => (r.Crop_Yield_ton || 0) > rows.reduce((sum, row) => sum + (row.Crop_Yield_ton || 0), 0) / rows.length);
    
    if (highYieldRows.length > 0) {
      const avgPH = highYieldRows.map(r => r.Soil_pH || 0).reduce((a, b) => a + b, 0) / highYieldRows.length;
      const avgMoisture = highYieldRows.map(r => r.Soil_Moisture || 0).reduce((a, b) => a + b, 0) / highYieldRows.length;
      
      recommendations.push(`Optimal soil pH for ${crop}: ${avgPH.toFixed(2)}`);
      recommendations.push(`Optimal soil moisture for ${crop}: ${avgMoisture.toFixed(1)}%`);
    }

    const highSustainabilityRows = rows.filter(r => (r.Sustainability_Score || 0) > 70);
    if (highSustainabilityRows.length > 0) {
      const avgFert = highSustainabilityRows.map(r => r.Fertilizer_Usage_kg || 0).reduce((a, b) => a + b, 0) / highSustainabilityRows.length;
      recommendations.push(`For sustainable ${crop} farming, use approximately ${avgFert.toFixed(1)} kg fertilizer per hectare`);
    }

    return recommendations;
  }

  // Get specific market price for a product
  async getMarketPrice(product: string): Promise<number | null> {
    const insights = await this.getMarketInsights(product);
    const insight = insights.find(i => i.product.toLowerCase() === product.toLowerCase());
    return insight ? insight.avgPrice : null;
  }

  // Get optimal conditions for a crop
  async getOptimalConditions(crop: string): Promise<FarmerInsight | null> {
    const insights = await this.getFarmerInsights(crop);
    return insights as FarmerInsight | null;
  }

  // Get market price data from csv.csv
  async getMarketPriceData(filters?: {
    commodity?: string;
    state?: string;
    district?: string;
    market?: string;
  }): Promise<MarketPriceData[]> {
    if (!this.marketPriceCache) {
      const data = this.parseCSV(this.marketPriceDataPath);
      this.marketPriceCache = data.map(row => ({
        state: row.state || '',
        district: row.district || '',
        market: row.market || '',
        commodity: row.commodity || '',
        variety: row.variety || '',
        arrivalDate: row.arrival_date || '',
        minPrice: typeof row.min_price === 'number' ? row.min_price : parseFloat(row.min_price) || 0,
        maxPrice: typeof row.max_price === 'number' ? row.max_price : parseFloat(row.max_price) || 0,
        modalPrice: typeof row.modal_price === 'number' ? row.modal_price : parseFloat(row.modal_price) || 0,
      })).filter(item => item.commodity && item.modalPrice > 0);
    }

    if (!filters) {
      return this.marketPriceCache;
    }

    return this.marketPriceCache.filter(item => {
      if (filters.commodity && !item.commodity.toLowerCase().includes(filters.commodity.toLowerCase())) {
        return false;
      }
      if (filters.state && !item.state.toLowerCase().includes(filters.state.toLowerCase())) {
        return false;
      }
      if (filters.district && !item.district.toLowerCase().includes(filters.district.toLowerCase())) {
        return false;
      }
      if (filters.market && !item.market.toLowerCase().includes(filters.market.toLowerCase())) {
        return false;
      }
      return true;
    });
  }

  // Get commodity price insights
  async getCommodityPriceInsights(commodity?: string): Promise<CommodityPriceInsight[]> {
    const data = await this.getMarketPriceData(commodity ? { commodity } : undefined);
    
    const commodityMap = new Map<string, MarketPriceData[]>();
    
    data.forEach(item => {
      const key = item.commodity.toLowerCase();
      if (!commodityMap.has(key)) {
        commodityMap.set(key, []);
      }
      commodityMap.get(key)!.push(item);
    });

    const insights: CommodityPriceInsight[] = [];

    commodityMap.forEach((items, commodityKey) => {
      const prices = items.map(i => i.modalPrice).filter(p => p > 0);
      const states = [...new Set(items.map(i => i.state))];
      const districts = [...new Set(items.map(i => i.district))];
      const markets = [...new Set(items.map(i => i.market))];
      const varieties = [...new Set(items.map(i => i.variety))];

      const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);

      insights.push({
        commodity: items[0].commodity,
        avgModalPrice: avgPrice,
        priceRange: { min: minPrice, max: maxPrice },
        states,
        districts,
        markets,
        varieties,
        totalRecords: items.length,
        recommendation: this.generateCommodityRecommendation(items[0].commodity, avgPrice, minPrice, maxPrice),
      });
    });

    return insights;
  }

  private generateCommodityRecommendation(commodity: string, avgPrice: number, minPrice: number, maxPrice: number): string {
    const priceSpread = ((maxPrice - minPrice) / avgPrice) * 100;
    
    if (priceSpread > 50) {
      return `High price volatility detected for ${commodity}. Price ranges from ₹${minPrice} to ₹${maxPrice} per quintal. Consider market timing carefully.`;
    } else if (priceSpread > 25) {
      return `Moderate price variation for ${commodity}. Average price: ₹${avgPrice.toFixed(2)} per quintal. Monitor market trends.`;
    } else {
      return `Stable pricing for ${commodity}. Average price: ₹${avgPrice.toFixed(2)} per quintal. Good market conditions.`;
    }
  }

  // Get best markets for a commodity (highest prices)
  async getBestMarkets(commodity: string, limit: number = 5): Promise<MarketPriceData[]> {
    const data = await this.getMarketPriceData({ commodity });
    return data
      .sort((a, b) => b.modalPrice - a.modalPrice)
      .slice(0, limit);
  }

  // Get price trends by state
  async getPriceByState(commodity: string): Promise<Record<string, { avgPrice: number; count: number }>> {
    const data = await this.getMarketPriceData({ commodity });
    const stateMap = new Map<string, number[]>();

    data.forEach(item => {
      if (!stateMap.has(item.state)) {
        stateMap.set(item.state, []);
      }
      stateMap.get(item.state)!.push(item.modalPrice);
    });

    const result: Record<string, { avgPrice: number; count: number }> = {};
    stateMap.forEach((prices, state) => {
      result[state] = {
        avgPrice: prices.reduce((a, b) => a + b, 0) / prices.length,
        count: prices.length,
      };
    });

    return result;
  }

  // Load crop recommendation dataset
  async getCropRecommendationData(): Promise<CropRecommendationData[]> {
    if (this.cropRecommendationCache) {
      return this.cropRecommendationCache;
    }

    const data = this.parseCSV(this.cropRecommendationPath);
    this.cropRecommendationCache = data.map(row => ({
      soilColor: row.Soilcolor || row.soilcolor || '',
      ph: parseFloat(row.Ph || row.ph || 0),
      k: parseFloat(row.K || row.k || 0),
      p: parseFloat(row.P || row.p || 0),
      n: parseFloat(row.N || row.n || 0),
      zn: parseFloat(row.Zn || row.zn || 0),
      s: parseFloat(row.S || row.s || 0),
      qv2m: {
        winter: parseFloat(row['QV2M-W'] || row['qv2m-w'] || 0),
        spring: parseFloat(row['QV2M-Sp'] || row['qv2m-sp'] || 0),
        summer: parseFloat(row['QV2M-Su'] || row['qv2m-su'] || 0),
        autumn: parseFloat(row['QV2M-Au'] || row['qv2m-au'] || 0),
      },
      temperature: {
        max: {
          winter: parseFloat(row['T2M_MAX-W'] || row['t2m_max-w'] || 0),
          spring: parseFloat(row['T2M_MAX-Sp'] || row['t2m_max-sp'] || 0),
          summer: parseFloat(row['T2M_MAX-Su'] || row['t2m_max-su'] || 0),
          autumn: parseFloat(row['T2M_MAX-Au'] || row['t2m_max-au'] || 0),
        },
        min: {
          winter: parseFloat(row['T2M_MIN-W'] || row['t2m_min-w'] || 0),
          spring: parseFloat(row['T2M_MIN-Sp'] || row['t2m_min-sp'] || 0),
          summer: parseFloat(row['T2M_MIN-Su'] || row['t2m_min-su'] || 0),
          autumn: parseFloat(row['T2M_MIN-Au'] || row['t2m_min-au'] || 0),
        },
      },
      precipitation: {
        winter: parseFloat(row['PRECTOTCORR-W'] || row['prectotcorr-w'] || 0),
        spring: parseFloat(row['PRECTOTCORR-Sp'] || row['prectotcorr-sp'] || 0),
        summer: parseFloat(row['PRECTOTCORR-Su'] || row['prectotcorr-su'] || 0),
        autumn: parseFloat(row['PRECTOTCORR-Au'] || row['prectotcorr-au'] || 0),
      },
      windSpeed: parseFloat(row.WD10M || row.wd10m || 0),
      soilWetness: parseFloat(row.GWETTOP || row.gwettop || 0),
      cloudAmount: parseFloat(row.CLOUD_AMT || row.cloud_amt || 0),
      windRange: parseFloat(row.WS2M_RANGE || row.ws2m_range || 0),
      pressure: parseFloat(row.PS || row.ps || 0),
      recommendedCrop: row.label || row.Label || '',
    })).filter(item => item.recommendedCrop && item.ph > 0);

    return this.cropRecommendationCache;
  }

  // Get crop recommendations based on soil and weather conditions
  async getCropRecommendations(params: {
    ph?: number;
    k?: number;
    p?: number;
    n?: number;
    zn?: number;
    s?: number;
    soilColor?: string;
    temperature?: { min: number; max: number };
    precipitation?: number;
    soilMoisture?: number;
  }): Promise<CropRecommendationResult[]> {
    const data = await this.getCropRecommendationData();
    
    // Calculate similarity scores for each crop
    const cropScores = new Map<string, { matches: number; total: number; reasons: string[] }>();

    data.forEach(item => {
      let matchScore = 0;
      let totalChecks = 0;
      const reasons: string[] = [];

      // Soil pH matching
      if (params.ph !== undefined) {
        totalChecks++;
        const phDiff = Math.abs(item.ph - params.ph);
        if (phDiff <= 0.5) {
          matchScore += 1;
          reasons.push(`pH ${item.ph.toFixed(2)} matches your ${params.ph.toFixed(2)}`);
        } else if (phDiff <= 1.0) {
          matchScore += 0.7;
          reasons.push(`pH ${item.ph.toFixed(2)} is close to your ${params.ph.toFixed(2)}`);
        }
      }

      // Soil color matching
      if (params.soilColor && item.soilColor.toLowerCase().includes(params.soilColor.toLowerCase())) {
        totalChecks++;
        matchScore += 1;
        reasons.push(`Soil color ${item.soilColor} matches`);
      }

      // Temperature matching (use average of seasons)
      if (params.temperature) {
        totalChecks++;
        const avgTemp = (
          item.temperature.max.winter + item.temperature.max.spring +
          item.temperature.max.summer + item.temperature.max.autumn +
          item.temperature.min.winter + item.temperature.min.spring +
          item.temperature.min.summer + item.temperature.min.autumn
        ) / 8;
        const userAvgTemp = (params.temperature.min + params.temperature.max) / 2;
        const tempDiff = Math.abs(avgTemp - userAvgTemp);
        if (tempDiff <= 5) {
          matchScore += 1;
          reasons.push(`Temperature range matches (${avgTemp.toFixed(1)}°C)`);
        } else if (tempDiff <= 10) {
          matchScore += 0.7;
          reasons.push(`Temperature range is close (${avgTemp.toFixed(1)}°C)`);
        }
      }

      // Precipitation matching
      if (params.precipitation !== undefined) {
        totalChecks++;
        const avgPrecip = (
          item.precipitation.winter + item.precipitation.spring +
          item.precipitation.summer + item.precipitation.autumn
        ) / 4;
        const precipDiff = Math.abs(avgPrecip - params.precipitation);
        if (precipDiff <= 2) {
          matchScore += 1;
          reasons.push(`Precipitation matches (${avgPrecip.toFixed(1)}mm)`);
        } else if (precipDiff <= 5) {
          matchScore += 0.7;
          reasons.push(`Precipitation is close (${avgPrecip.toFixed(1)}mm)`);
        }
      }

      // Soil moisture matching
      if (params.soilMoisture !== undefined) {
        totalChecks++;
        const avgMoisture = (
          item.qv2m.winter + item.qv2m.spring +
          item.qv2m.summer + item.qv2m.autumn
        ) / 4;
        const moistureDiff = Math.abs(avgMoisture - params.soilMoisture);
        if (moistureDiff <= 2) {
          matchScore += 1;
          reasons.push(`Soil moisture matches (${avgMoisture.toFixed(1)})`);
        } else if (moistureDiff <= 5) {
          matchScore += 0.7;
          reasons.push(`Soil moisture is close (${avgMoisture.toFixed(1)})`);
        }
      }

      if (totalChecks > 0) {
        const score = (matchScore / totalChecks) * 100;
        const crop = item.recommendedCrop;
        
        if (!cropScores.has(crop)) {
          cropScores.set(crop, { matches: 0, total: 0, reasons: [] });
        }
        
        const existing = cropScores.get(crop)!;
        existing.matches += score;
        existing.total += 1;
        if (reasons.length > 0 && !existing.reasons.includes(reasons[0])) {
          existing.reasons.push(...reasons.slice(0, 2)); // Limit reasons
        }
      }
    });

    // Calculate average scores and get optimal conditions
    const recommendations: CropRecommendationResult[] = [];
    
    cropScores.forEach((score, crop) => {
      const avgScore = score.total > 0 ? score.matches / score.total : 0;
      
      // Get optimal conditions for this crop
      const cropData = data.filter(d => d.recommendedCrop === crop);
      if (cropData.length === 0) return;

      const phValues = cropData.map(d => d.ph).filter(p => p > 0);
      const kValues = cropData.map(d => d.k).filter(k => k > 0);
      const pValues = cropData.map(d => d.p).filter(p => p > 0);
      const temps = cropData.flatMap(d => [
        d.temperature.max.winter, d.temperature.max.spring,
        d.temperature.max.summer, d.temperature.max.autumn,
        d.temperature.min.winter, d.temperature.min.spring,
        d.temperature.min.summer, d.temperature.min.autumn,
      ]).filter(t => t > 0);
      const precip = cropData.flatMap(d => [
        d.precipitation.winter, d.precipitation.spring,
        d.precipitation.summer, d.precipitation.autumn,
      ]).filter(p => p >= 0);

      recommendations.push({
        crop,
        confidence: Math.min(100, Math.round(avgScore)),
        matchScore: Math.round(avgScore),
        soilMatch: params.ph ? Math.round(avgScore * 0.6) : 0,
        weatherMatch: params.temperature ? Math.round(avgScore * 0.4) : 0,
        reasons: score.reasons.slice(0, 3),
        optimalConditions: {
          ph: {
            min: Math.min(...phValues),
            max: Math.max(...phValues),
            optimal: phValues.reduce((a, b) => a + b, 0) / phValues.length,
          },
          k: {
            min: Math.min(...kValues),
            max: Math.max(...kValues),
            optimal: kValues.reduce((a, b) => a + b, 0) / kValues.length,
          },
          p: {
            min: Math.min(...pValues),
            max: Math.max(...pValues),
            optimal: pValues.reduce((a, b) => a + b, 0) / pValues.length,
          },
          temperature: {
            min: Math.min(...temps),
            max: Math.max(...temps),
            optimal: temps.reduce((a, b) => a + b, 0) / temps.length,
          },
          precipitation: {
            min: Math.min(...precip),
            max: Math.max(...precip),
            optimal: precip.reduce((a, b) => a + b, 0) / precip.length,
          },
        },
      });
    });

    // Sort by match score descending
    return recommendations.sort((a, b) => b.matchScore - a.matchScore);
  }

  // Get all available crops from recommendation dataset
  async getAvailableCrops(): Promise<string[]> {
    const data = await this.getCropRecommendationData();
    const crops = new Set<string>();
    data.forEach(item => {
      if (item.recommendedCrop) {
        crops.add(item.recommendedCrop);
      }
    });
    return Array.from(crops).sort();
  }

  // Get optimal conditions for a specific crop
  async getOptimalConditionsForCrop(crop: string): Promise<CropRecommendationData | null> {
    const data = await this.getCropRecommendationData();
    const cropData = data.filter(d => d.recommendedCrop.toLowerCase() === crop.toLowerCase());
    
    if (cropData.length === 0) return null;

    // Return average optimal conditions
    const avg = cropData.reduce((acc, item) => ({
      soilColor: item.soilColor, // Most common
      ph: acc.ph + item.ph,
      k: acc.k + item.k,
      p: acc.p + item.p,
      n: acc.n + item.n,
      zn: acc.zn + item.zn,
      s: acc.s + item.s,
      qv2m: {
        winter: acc.qv2m.winter + item.qv2m.winter,
        spring: acc.qv2m.spring + item.qv2m.spring,
        summer: acc.qv2m.summer + item.qv2m.summer,
        autumn: acc.qv2m.autumn + item.qv2m.autumn,
      },
      temperature: {
        max: {
          winter: acc.temperature.max.winter + item.temperature.max.winter,
          spring: acc.temperature.max.spring + item.temperature.max.spring,
          summer: acc.temperature.max.summer + item.temperature.max.summer,
          autumn: acc.temperature.max.autumn + item.temperature.max.autumn,
        },
        min: {
          winter: acc.temperature.min.winter + item.temperature.min.winter,
          spring: acc.temperature.min.spring + item.temperature.min.spring,
          summer: acc.temperature.min.summer + item.temperature.min.summer,
          autumn: acc.temperature.min.autumn + item.temperature.min.autumn,
        },
      },
      precipitation: {
        winter: acc.precipitation.winter + item.precipitation.winter,
        spring: acc.precipitation.spring + item.precipitation.spring,
        summer: acc.precipitation.summer + item.precipitation.summer,
        autumn: acc.precipitation.autumn + item.precipitation.autumn,
      },
      windSpeed: acc.windSpeed + item.windSpeed,
      soilWetness: acc.soilWetness + item.soilWetness,
      cloudAmount: acc.cloudAmount + item.cloudAmount,
      windRange: acc.windRange + item.windRange,
      pressure: acc.pressure + item.pressure,
      recommendedCrop: crop,
    }), {
      soilColor: '',
      ph: 0, k: 0, p: 0, n: 0, zn: 0, s: 0,
      qv2m: { winter: 0, spring: 0, summer: 0, autumn: 0 },
      temperature: {
        max: { winter: 0, spring: 0, summer: 0, autumn: 0 },
        min: { winter: 0, spring: 0, summer: 0, autumn: 0 },
      },
      precipitation: { winter: 0, spring: 0, summer: 0, autumn: 0 },
      windSpeed: 0, soilWetness: 0, cloudAmount: 0, windRange: 0, pressure: 0,
      recommendedCrop: crop,
    });

    const count = cropData.length;
    return {
      soilColor: cropData[0].soilColor,
      ph: avg.ph / count,
      k: avg.k / count,
      p: avg.p / count,
      n: avg.n / count,
      zn: avg.zn / count,
      s: avg.s / count,
      qv2m: {
        winter: avg.qv2m.winter / count,
        spring: avg.qv2m.spring / count,
        summer: avg.qv2m.summer / count,
        autumn: avg.qv2m.autumn / count,
      },
      temperature: {
        max: {
          winter: avg.temperature.max.winter / count,
          spring: avg.temperature.max.spring / count,
          summer: avg.temperature.max.summer / count,
          autumn: avg.temperature.max.autumn / count,
        },
        min: {
          winter: avg.temperature.min.winter / count,
          spring: avg.temperature.min.spring / count,
          summer: avg.temperature.min.summer / count,
          autumn: avg.temperature.min.autumn / count,
        },
      },
      precipitation: {
        winter: avg.precipitation.winter / count,
        spring: avg.precipitation.spring / count,
        summer: avg.precipitation.summer / count,
        autumn: avg.precipitation.autumn / count,
      },
      windSpeed: avg.windSpeed / count,
      soilWetness: avg.soilWetness / count,
      cloudAmount: avg.cloudAmount / count,
      windRange: avg.windRange / count,
      pressure: avg.pressure / count,
      recommendedCrop: crop,
    };
  }
}
