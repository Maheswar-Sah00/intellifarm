import { NextRequest, NextResponse } from 'next/server';
import { DatasetAnalyzer } from '@/backend/services/datasetAnalyzer';

const analyzer = new DatasetAnalyzer();

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const action = searchParams.get('action'); // 'recommend', 'crops', 'optimal', 'conditions'

    if (action === 'crops') {
      // Get all available crops
      const crops = await analyzer.getAvailableCrops();
      return NextResponse.json({ crops });
    } else if (action === 'optimal') {
      // Get optimal conditions for a specific crop
      const crop = searchParams.get('crop');
      if (!crop) {
        return NextResponse.json(
          { error: 'Crop parameter is required for optimal conditions' },
          { status: 400 }
        );
      }
      const conditions = await analyzer.getOptimalConditionsForCrop(crop);
      if (!conditions) {
        return NextResponse.json(
          { error: `Crop "${crop}" not found in dataset` },
          { status: 404 }
        );
      }
      return NextResponse.json({ crop, conditions });
    } else if (action === 'recommend' || !action) {
      // Get crop recommendations based on parameters
      const ph = searchParams.get('ph') ? parseFloat(searchParams.get('ph')!) : undefined;
      const k = searchParams.get('k') ? parseFloat(searchParams.get('k')!) : undefined;
      const p = searchParams.get('p') ? parseFloat(searchParams.get('p')!) : undefined;
      const n = searchParams.get('n') ? parseFloat(searchParams.get('n')!) : undefined;
      const zn = searchParams.get('zn') ? parseFloat(searchParams.get('zn')!) : undefined;
      const s = searchParams.get('s') ? parseFloat(searchParams.get('s')!) : undefined;
      const soilColor = searchParams.get('soilColor') || undefined;
      const tempMin = searchParams.get('tempMin') ? parseFloat(searchParams.get('tempMin')!) : undefined;
      const tempMax = searchParams.get('tempMax') ? parseFloat(searchParams.get('tempMax')!) : undefined;
      const precipitation = searchParams.get('precipitation') ? parseFloat(searchParams.get('precipitation')!) : undefined;
      const soilMoisture = searchParams.get('soilMoisture') ? parseFloat(searchParams.get('soilMoisture')!) : undefined;

      const recommendations = await analyzer.getCropRecommendations({
        ph,
        k,
        p,
        n,
        zn,
        s,
        soilColor,
        temperature: tempMin !== undefined && tempMax !== undefined ? { min: tempMin, max: tempMax } : undefined,
        precipitation,
        soilMoisture,
      });

      return NextResponse.json({
        recommendations: recommendations.slice(0, 10), // Top 10 recommendations
        total: recommendations.length,
      });
    } else {
      return NextResponse.json(
        { error: 'Invalid action. Use: recommend, crops, optimal, or conditions' },
        { status: 400 }
      );
    }
  } catch (error: any) {
    console.error('Crop recommendations API error:', error);
    return NextResponse.json(
      { error: 'Failed to get crop recommendations', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      ph,
      k,
      p,
      n,
      zn,
      s,
      soilColor,
      temperature,
      precipitation,
      soilMoisture,
    } = body;

    const recommendations = await analyzer.getCropRecommendations({
      ph,
      k,
      p,
      n,
      zn,
      s,
      soilColor,
      temperature,
      precipitation,
      soilMoisture,
    });

    return NextResponse.json({
      recommendations: recommendations.slice(0, 10),
      total: recommendations.length,
    });
  } catch (error: any) {
    console.error('Crop recommendations API error:', error);
    return NextResponse.json(
      { error: 'Failed to get crop recommendations', details: error.message },
      { status: 500 }
    );
  }
}
