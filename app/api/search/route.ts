import { NextRequest, NextResponse } from 'next/server';
import { TavilyService } from '@/backend/services/tavily-service';

const tavilyService = new TavilyService();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query, searchDepth, includeAnswer, includeImages, maxResults, includeDomains, excludeDomains, topic, searchType } = body;

    if (!query || typeof query !== 'string') {
      return NextResponse.json(
        { error: 'Query is required and must be a string' },
        { status: 400 }
      );
    }

    // Check if API key is configured
    if (!process.env.TAVILY_API_KEY) {
      return NextResponse.json(
        { error: 'Tavily API key is not configured. Please set TAVILY_API_KEY in your environment variables.' },
        { status: 500 }
      );
    }

    let result;

    // Use specialized search methods based on searchType
    switch (searchType) {
      case 'agricultural':
        result = await tavilyService.searchAgriculturalInfo(query, {
          searchDepth: searchDepth || 'advanced',
          includeAnswer: includeAnswer !== false,
          includeImages: includeImages === true,
          maxResults: maxResults || 5,
        });
        break;
      case 'market':
        result = await tavilyService.searchMarketInfo(query, {
          maxResults: maxResults || 5,
        });
        break;
      case 'weather':
        const location = body.location;
        result = await tavilyService.searchWeatherInfo(query, location);
        break;
      default:
        // General search
        result = await tavilyService.search({
          query,
          searchDepth: searchDepth || 'basic',
          includeAnswer: includeAnswer !== false,
          includeImages: includeImages === true,
          maxResults: maxResults || 5,
          includeDomains,
          excludeDomains,
          topic: topic || 'general',
        });
    }

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Tavily API route error:', error);
    return NextResponse.json(
      {
        error: 'Failed to perform search',
        details: error.message || 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get('query');
    const searchType = searchParams.get('type') || 'general';
    const maxResults = parseInt(searchParams.get('maxResults') || '5');

    if (!query) {
      return NextResponse.json(
        { error: 'Query parameter is required' },
        { status: 400 }
      );
    }

    // Check if API key is configured
    if (!process.env.TAVILY_API_KEY) {
      return NextResponse.json(
        { error: 'Tavily API key is not configured. Please set TAVILY_API_KEY in your environment variables.' },
        { status: 500 }
      );
    }

    let result;

    switch (searchType) {
      case 'agricultural':
        result = await tavilyService.searchAgriculturalInfo(query, { maxResults });
        break;
      case 'market':
        result = await tavilyService.searchMarketInfo(query, { maxResults });
        break;
      case 'weather':
        const location = searchParams.get('location');
        result = await tavilyService.searchWeatherInfo(query, location || undefined);
        break;
      default:
        result = await tavilyService.search({
          query,
          searchDepth: 'basic',
          includeAnswer: true,
          maxResults,
        });
    }

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Tavily API route error:', error);
    return NextResponse.json(
      {
        error: 'Failed to perform search',
        details: error.message || 'Unknown error',
      },
      { status: 500 }
    );
  }
}
