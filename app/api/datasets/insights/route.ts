import { NextRequest, NextResponse } from 'next/server';
import { DatasetAnalyzer } from '@/backend/services/datasetAnalyzer';

const analyzer = new DatasetAnalyzer();

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const type = searchParams.get('type'); // 'market', 'farmer', or 'commodity-prices'
    const product = searchParams.get('product');
    const crop = searchParams.get('crop');
    const commodity = searchParams.get('commodity');

    if (type === 'market') {
      const insights = await analyzer.getMarketInsights(product || undefined);
      return NextResponse.json({ insights, type: 'market' });
    } else if (type === 'farmer') {
      const insights = await analyzer.getFarmerInsights(crop || undefined);
      return NextResponse.json({ insights, type: 'farmer' });
    } else if (type === 'commodity-prices') {
      const insights = await analyzer.getCommodityPriceInsights(commodity || undefined);
      return NextResponse.json({ insights, type: 'commodity-prices' });
    } else if (type === 'crop-recommendations') {
      const ph = searchParams.get('ph') ? parseFloat(searchParams.get('ph')!) : undefined;
      const soilColor = searchParams.get('soilColor') || undefined;
      const tempMin = searchParams.get('tempMin') ? parseFloat(searchParams.get('tempMin')!) : undefined;
      const tempMax = searchParams.get('tempMax') ? parseFloat(searchParams.get('tempMax')!) : undefined;
      const precipitation = searchParams.get('precipitation') ? parseFloat(searchParams.get('precipitation')!) : undefined;
      const soilMoisture = searchParams.get('soilMoisture') ? parseFloat(searchParams.get('soilMoisture')!) : undefined;

      const recommendations = await analyzer.getCropRecommendations({
        ph,
        soilColor,
        temperature: tempMin !== undefined && tempMax !== undefined ? { min: tempMin, max: tempMax } : undefined,
        precipitation,
        soilMoisture,
      });
      return NextResponse.json({ recommendations, type: 'crop-recommendations' });
    } else {
      // Return all available insights
      const marketInsights = await analyzer.getMarketInsights();
      const farmerInsights = await analyzer.getFarmerInsights();
      const commodityInsights = await analyzer.getCommodityPriceInsights();
      const availableCrops = await analyzer.getAvailableCrops();
      return NextResponse.json({
        market: marketInsights,
        farmer: farmerInsights,
        commodityPrices: commodityInsights,
        availableCrops,
      });
    }
  } catch (error: any) {
    console.error('Dataset insights error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dataset insights', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { query, type } = await request.json();
    
    // Simple query processing
    const queryLower = (query || '').toLowerCase();
    
    if (type === 'market' || queryLower.includes('price') || queryLower.includes('market') || queryLower.includes('demand')) {
      const product = extractProductFromQuery(query);
      const insights = await analyzer.getMarketInsights(product);
      
      if (product && insights.length > 0) {
        return NextResponse.json({ 
          result: insights[0],
          query,
          type: 'market'
        });
      }
      
      return NextResponse.json({ 
        results: insights,
        query,
        type: 'market'
      });
    } else if (type === 'farmer' || queryLower.includes('crop') || queryLower.includes('soil') || queryLower.includes('yield')) {
      const crop = extractCropFromQuery(query);
      const insights = await analyzer.getFarmerInsights(crop);
      
      return NextResponse.json({ 
        result: insights,
        query,
        type: 'farmer'
      });
    } else {
      // Try both
      const marketInsights = await analyzer.getMarketInsights();
      const farmerInsights = await analyzer.getFarmerInsights();
      
      return NextResponse.json({
        market: marketInsights,
        farmer: farmerInsights,
        query,
      });
    }
  } catch (error: any) {
    console.error('Dataset query error:', error);
    return NextResponse.json(
      { error: 'Failed to process dataset query', details: error.message },
      { status: 500 }
    );
  }
}

function extractProductFromQuery(query: string): string | undefined {
  const products = ['rice', 'wheat', 'corn', 'soybean', 'cotton', 'tomato'];
  const queryLower = query.toLowerCase();
  return products.find(p => queryLower.includes(p));
}

function extractCropFromQuery(query: string): string | undefined {
  const crops = ['rice', 'wheat', 'corn', 'soybean', 'cotton', 'tomato'];
  const queryLower = query.toLowerCase();
  return crops.find(c => queryLower.includes(c));
}
