import { NextRequest, NextResponse } from 'next/server';
import { requireClerkAuth } from '@/middleware/clerk';
import { saveUploadedFile } from '@/utils/upload';
import { analyzeImage } from '@/services/ml-service';
import { createMLResult } from '@/db/queries/photos';
import { z } from 'zod';

export async function POST(request: NextRequest) {
    try {
    await requireClerkAuth();
    const formData = await request.formData();
      const file = formData.get('file') as File;
      const farmId = formData.get('farmId') as string;
      
      if (!file) {
        return NextResponse.json(
          { error: 'No file provided' },
          { status: 400 }
        );
      }
      
      if (!farmId) {
        return NextResponse.json(
          { error: 'Farm ID is required' },
          { status: 400 }
        );
      }
      
      // Save uploaded file
      const imageUrl = await saveUploadedFile(file);
      
      // Analyze image with ML
      const mlAnalysis = await analyzeImage(imageUrl);
      
      // Save ML result to database (optional - continue even if DB fails)
      try {
        const mlResult = await createMLResult({
          farmId,
          ...mlAnalysis,
        });
        return NextResponse.json(mlResult, { status: 201 });
      } catch (dbError: any) {
        // If database doesn't exist, return ML analysis without DB storage
        if (dbError?.code === '3D000' || dbError?.code === '42P01' || dbError?.message?.includes('does not exist')) {
          return NextResponse.json({
            id: 'temp-' + Date.now(),
            farmId,
            ...mlAnalysis,
            timestamp: new Date().toISOString(),
          }, { status: 201 });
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
      console.error('Upload photo error:', error);
    }
    
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to upload photo' },
      { status: 500 }
    );
  }
}
