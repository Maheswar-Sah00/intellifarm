import { tavily } from '@tavily/core';

export interface TavilySearchOptions {
  query: string;
  searchDepth?: 'basic' | 'advanced';
  includeAnswer?: boolean;
  includeImages?: boolean;
  includeRawContent?: boolean;
  maxResults?: number;
  includeDomains?: string[];
  excludeDomains?: string[];
  topic?: 'general' | 'news';
}

export interface TavilySearchResult {
  query: string;
  followUpQuestions?: string[];
  answer?: string;
  responseTime?: number;
  images?: string[];
  results: Array<{
    title: string;
    url: string;
    content: string;
    rawContent?: string;
    score: number;
    publishedDate?: string;
  }>;
}

export class TavilyService {
  private client: ReturnType<typeof tavily>;

  constructor(apiKey?: string) {
    this.client = tavily({
      apiKey: apiKey || process.env.TAVILY_API_KEY || '',
    });
  }

  /**
   * Perform a web search using Tavily
   */
  async search(options: TavilySearchOptions): Promise<TavilySearchResult> {
    try {
      // Tavily search expects query as first parameter, options as second
      const searchOptions: any = {
        search_depth: options.searchDepth || 'basic',
        include_answer: options.includeAnswer ?? true,
        include_images: options.includeImages ?? false,
        include_raw_content: options.includeRawContent ?? false,
        max_results: options.maxResults || 5,
      };
      
      if (options.includeDomains) {
        searchOptions.include_domains = options.includeDomains;
      }
      
      if (options.excludeDomains) {
        searchOptions.exclude_domains = options.excludeDomains;
      }
      
      if (options.topic) {
        searchOptions.topic = options.topic;
      }
      
      const result = await this.client.search(options.query, searchOptions);

      // Handle both snake_case and camelCase response formats
      return {
        query: result.query || options.query,
        followUpQuestions: result.follow_up_questions || result.followUpQuestions || [],
        answer: result.answer || '',
        responseTime: result.response_time || result.responseTime,
        images: result.images || [],
        results: (result.results || []).map((r: any) => ({
          title: r.title || '',
          url: r.url || '',
          content: r.content || '',
          rawContent: r.raw_content || r.rawContent,
          score: r.score || 0,
          publishedDate: r.published_date || r.publishedDate,
        })),
      };
    } catch (error: any) {
      console.error('Tavily search error:', error);
      throw new Error(`Tavily search failed: ${error.message || 'Unknown error'}`);
    }
  }

  /**
   * Search for agricultural/farming related information
   */
  async searchAgriculturalInfo(query: string, options?: Partial<TavilySearchOptions>): Promise<TavilySearchResult> {
    return this.search({
      query,
      searchDepth: options?.searchDepth || 'advanced',
      includeAnswer: options?.includeAnswer ?? true,
      includeImages: options?.includeImages ?? false,
      maxResults: options?.maxResults || 5,
      topic: 'general',
      ...options,
    });
  }

  /**
   * Search for market prices and trends
   */
  async searchMarketInfo(query: string, options?: Partial<TavilySearchOptions>): Promise<TavilySearchResult> {
    return this.search({
      query,
      searchDepth: 'advanced',
      includeAnswer: true,
      maxResults: options?.maxResults || 5,
      topic: 'general',
      ...options,
    });
  }

  /**
   * Search for weather and climate information
   */
  async searchWeatherInfo(query: string, location?: string): Promise<TavilySearchResult> {
    const fullQuery = location ? `${query} ${location}` : query;
    return this.search({
      query: fullQuery,
      searchDepth: 'basic',
      includeAnswer: true,
      maxResults: 3,
    });
  }
}
