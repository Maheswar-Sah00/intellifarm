import { NextRequest, NextResponse } from 'next/server';
import { DatasetAnalyzer } from '@/backend/services/datasetAnalyzer';

const analyzer = new DatasetAnalyzer();

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const commodity = searchParams.get('commodity');
    const state = searchParams.get('state');
    const district = searchParams.get('district');
    const market = searchParams.get('market');
    const type = searchParams.get('type'); // 'data', 'insights', 'best-markets', 'by-state'

    if (type === 'insights') {
      const insights = await analyzer.getCommodityPriceInsights(commodity || undefined);
      return NextResponse.json({ insights, type: 'insights' });
    } else if (type === 'best-markets') {
      if (!commodity) {
        return NextResponse.json(
          { error: 'Commodity parameter is required for best-markets' },
          { status: 400 }
        );
      }
      const limit = parseInt(searchParams.get('limit') || '5');
      const bestMarkets = await analyzer.getBestMarkets(commodity, limit);
      return NextResponse.json({ markets: bestMarkets, commodity });
    } else if (type === 'by-state') {
      if (!commodity) {
        return NextResponse.json(
          { error: 'Commodity parameter is required for by-state' },
          { status: 400 }
        );
      }
      const priceByState = await analyzer.getPriceByState(commodity);
      return NextResponse.json({ prices: priceByState, commodity });
    } else {
      // Default: return filtered market price data
      const filters: any = {};
      if (commodity) filters.commodity = commodity;
      if (state) filters.state = state;
      if (district) filters.district = district;
      if (market) filters.market = market;

      const data = await analyzer.getMarketPriceData(Object.keys(filters).length > 0 ? filters : undefined);
      
      // Add pagination
      const page = parseInt(searchParams.get('page') || '1');
      const limit = parseInt(searchParams.get('limit') || '50');
      const start = (page - 1) * limit;
      const end = start + limit;
      const paginatedData = data.slice(start, end);

      return NextResponse.json({
        data: paginatedData,
        total: data.length,
        page,
        limit,
        totalPages: Math.ceil(data.length / limit),
      });
    }
  } catch (error: any) {
    console.error('Market prices API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch market prices', details: error.message },
      { status: 500 }
    );
  }
}
