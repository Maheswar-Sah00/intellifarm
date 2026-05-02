import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

/**
 * API endpoint to serve the crop recommendation model JSON
 * This allows the client-side code to load the model via fetch
 */
export async function GET() {
  try {
    const modelPath = path.join(process.cwd(), 'backend', 'models', 'crop-recommendation-model.json');
    
    if (!fs.existsSync(modelPath)) {
      return NextResponse.json(
        { error: 'Model not found. Please train the model first using: npm run train:model' },
        { status: 404 }
      );
    }

    const modelData = fs.readFileSync(modelPath, 'utf-8');
    const model = JSON.parse(modelData);

    return NextResponse.json(model, {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
      },
    });
  } catch (error) {
    console.error('Error serving crop recommendation model:', error);
    return NextResponse.json(
      { error: 'Failed to load model' },
      { status: 500 }
    );
  }
}

