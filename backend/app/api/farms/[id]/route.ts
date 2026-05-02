import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireClerkAuth } from '@/middleware/clerk';
import { getFarmById, updateFarm, deleteFarm } from '@/db/queries/farms';

const updateFarmSchema = z.object({
  name: z.string().min(1).optional(),
  area: z.number().positive().optional(),
  crop: z.string().optional(),
  plantingDate: z.string().optional(),
  soilType: z.enum(['Sandy', 'Loamy', 'Clay', 'Unknown']).optional(),
  location: z.object({
    lat: z.number(),
    lng: z.number(),
    polygon: z.array(z.array(z.number())).optional(),
  }).optional(),
  healthScore: z.number().min(0).max(100).optional(),
  region: z.string().optional(),
}).partial();

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requireClerkAuth();
    try {
      const farm = await getFarmById(params.id);
      
      if (!farm) {
        return NextResponse.json(
          { error: 'Farm not found' },
          { status: 404 }
        );
      }
      
      return NextResponse.json(farm);
    } catch (dbError: any) {
      // If database doesn't exist, return 404
      if (dbError?.code === '3D000' || dbError?.code === '42P01' || dbError?.message?.includes('does not exist')) {
        return NextResponse.json(
          { error: 'Farm not found' },
          { status: 404 }
        );
      }
      throw dbError;
    }
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    // Only log unexpected errors (not database connection errors)
    if (error?.code !== '3D000' && error?.code !== '42P01' && !error?.message?.includes('does not exist')) {
      console.error('Get farm error:', error);
    }
    return NextResponse.json(
      { error: 'Failed to get farm' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
    try {
    await requireClerkAuth();
      const body = await request.json();
      const updates = updateFarmSchema.parse(body);
      
      const farm = await updateFarm(params.id, updates);
      
      if (!farm) {
        return NextResponse.json(
          { error: 'Farm not found' },
          { status: 404 }
        );
      }
      
      return NextResponse.json(farm);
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
      
      console.error('Update farm error:', error);
      return NextResponse.json(
        { error: 'Failed to update farm' },
        { status: 500 }
      );
    }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
    try {
    await requireClerkAuth();
      const deleted = await deleteFarm(params.id);
      
      if (!deleted) {
        return NextResponse.json(
          { error: 'Farm not found' },
          { status: 404 }
        );
      }
      
      return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
      console.error('Delete farm error:', error);
      return NextResponse.json(
        { error: 'Failed to delete farm' },
        { status: 500 }
      );
    }
}
