import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClerkAuth } from '@/middleware/clerk';
import { getFarmsByUserId, createFarm } from '@/db/queries/farms';

const createFarmSchema = z.object({
  name: z.string().min(1),
  area: z.number().positive(),
  crop: z.string().optional(),
  plantingDate: z.string().optional(),
  soilType: z.enum(['Sandy', 'Loamy', 'Clay', 'Unknown']).optional(),
  location: z.object({
    lat: z.number(),
    lng: z.number(),
    polygon: z.array(z.array(z.number())).optional(),
  }),
  healthScore: z.number().min(0).max(100).optional(),
  region: z.string().optional(),
});

export async function GET(request: NextRequest) {
    try {
    const userId = await requireClerkAuth();
    const farms = await getFarmsByUserId(userId);
      return NextResponse.json(farms);
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
      console.error('Get farms error:', error);
      return NextResponse.json(
        { error: 'Failed to get farms' },
        { status: 500 }
      );
    }
}

export async function POST(request: NextRequest) {
    try {
    const userId = await requireClerkAuth();
      const body = await request.json();
      const farmData = createFarmSchema.parse(body);
      
    const farm = await createFarm(userId, {
        ...farmData,
        soilType: farmData.soilType || 'Unknown',
        healthScore: farmData.healthScore || 0,
      });
      
      return NextResponse.json(farm, { status: 201 });
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: 'Invalid request data', details: error.issues },
          { status: 400 }
        );
      }
      
      console.error('Create farm error:', error);
      return NextResponse.json(
        { error: 'Failed to create farm' },
        { status: 500 }
      );
    }
}
