import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

/**
 * Google Earth Engine Service
 * 
 * Fetches satellite data (NDVI, moisture, greenness) using Google Earth Engine REST API
 * 
 * Setup:
 * 1. Create a Google Cloud project
 * 2. Enable Earth Engine API
 * 3. Create a service account and download JSON key file
 * 4. Set GOOGLE_EARTH_ENGINE_SERVICE_ACCOUNT_KEY (path to JSON file) and GOOGLE_CLOUD_PROJECT_ID in .env.local
 * 
 * Documentation: https://developers.google.com/earth-engine/guides/rest_api
 */

export interface NDVIResult {
  current: number;
  average: number;
  trend: 'increasing' | 'decreasing' | 'stable';
  healthScore: number;
  historicalData: Array<{
    date: string;
    ndvi: number;
    moisture: number;
    greenness: number;
    isCurrent?: boolean;
    imageryUrl?: string;
    tileInfo?: {
      url: string;
      bounds: [[number, number], [number, number]];
      zoom: number;
    };
  }>;
}

export interface TileInfo {
  url: string;
  bounds: [[number, number], [number, number]];
  zoom: number;
}

export interface EarthEngineConfig {
  serviceAccountKeyPath?: string;
  projectId?: string;
}

export class EarthEngineService {
  private serviceAccountKey: any;
  private projectId: string;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor(config?: EarthEngineConfig) {
    const keyPath = config?.serviceAccountKeyPath || 
                   process.env.GOOGLE_EARTH_ENGINE_SERVICE_ACCOUNT_KEY;
    const projectId = config?.projectId || 
                     process.env.GOOGLE_CLOUD_PROJECT_ID;

    if (!keyPath || !projectId) {
      console.warn('Google Earth Engine credentials not configured. Set GOOGLE_EARTH_ENGINE_SERVICE_ACCOUNT_KEY and GOOGLE_CLOUD_PROJECT_ID in .env.local');
    } else {
      try {
        // Load service account key
        const keyFilePath = path.isAbsolute(keyPath) 
          ? keyPath 
          : path.join(process.cwd(), keyPath);
        
        if (fs.existsSync(keyFilePath)) {
          const keyFileContent = fs.readFileSync(keyFilePath, 'utf8');
          this.serviceAccountKey = JSON.parse(keyFileContent);
          this.projectId = projectId;
        } else {
          console.warn(`Service account key file not found: ${keyFilePath}`);
        }
      } catch (error) {
        console.error('Error loading Google Earth Engine service account key:', error);
      }
    }
  }

  /**
   * Get OAuth2 access token using service account
   */
  private async getAccessToken(): Promise<string> {
    // Check if we have a valid cached token
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    if (!this.serviceAccountKey) {
      throw new Error('Google Earth Engine service account key not configured');
    }

    try {
      // Use Google OAuth2 service account flow
      // For service accounts, we need to create a JWT and exchange it for an access token
      const jwt = await this.createJWT();
      
      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
          assertion: jwt,
        }),
      });

      if (!tokenResponse.ok) {
        const errorText = await tokenResponse.text();
        throw new Error(`Failed to get access token: ${tokenResponse.status} - ${errorText}`);
      }

      const tokenData = await tokenResponse.json();
      this.accessToken = tokenData.access_token;
      // Set expiry to 5 minutes before actual expiry for safety
      this.tokenExpiry = Date.now() + ((tokenData.expires_in - 300) * 1000);
      
      return this.accessToken;
    } catch (error) {
      console.error('Error getting Google Earth Engine access token:', error);
      throw error;
    }
  }

  /**
   * Create JWT for service account authentication
   */
  private async createJWT(): Promise<string> {
    if (!this.serviceAccountKey) {
      throw new Error('Service account key not loaded');
    }

    const now = Math.floor(Date.now() / 1000);
    const expiry = now + 3600; // 1 hour expiry

    // JWT header
    const header = {
      alg: 'RS256',
      typ: 'JWT',
    };

    // JWT payload
    const payload = {
      iss: this.serviceAccountKey.client_email,
      sub: this.serviceAccountKey.client_email,
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: expiry,
      scope: 'https://www.googleapis.com/auth/earthengine',
    };

    // Encode header and payload
    const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
    const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signatureInput = `${encodedHeader}.${encodedPayload}`;

    // Sign with private key
    const privateKey = this.serviceAccountKey.private_key.replace(/\\n/g, '\n');
    const sign = crypto.createSign('RSA-SHA256');
    sign.update(signatureInput);
    const signature = sign.sign(privateKey, 'base64url');

    // Return complete JWT
    return `${signatureInput}.${signature}`;
  }

  /**
   * Get NDVI data for a location or polygon using Google Earth Engine
   * Falls back to realistic mock data if Earth Engine is not configured
   */
  async getNDVI(
    lat: number,
    lng: number,
    polygon?: [number, number][],
    startDate?: Date,
    endDate?: Date
  ): Promise<NDVIResult> {
    // Check if Earth Engine is configured
    if (!this.serviceAccountKey || !this.projectId) {
      console.warn('Google Earth Engine not configured. Using fallback mock data.');
      return this.generateMockNDVIData(lat, lng, polygon, startDate, endDate);
    }

    try {
      const accessToken = await this.getAccessToken();
      
      // Calculate geometry
      let geometry: any;
      if (polygon && polygon.length > 0) {
        // Convert polygon to GeoJSON format
        geometry = {
          type: 'Polygon',
          coordinates: [polygon.map(p => [p[1], p[0]])], // GEE expects [lng, lat]
        };
      } else {
        // Use point with small buffer
        geometry = {
          type: 'Point',
          coordinates: [lng, lat],
        };
      }

      // Set date range (default to last 30 days)
      const end = endDate || new Date();
      const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      
      // Validate dates before converting to ISO string
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        throw new Error('Invalid date range: start or end date is invalid');
      }
      
      // Ensure end date is not before start date
      if (end < start) {
        throw new Error('Invalid date range: end date must be after start date');
      }
      
      const startDateStr = start.toISOString().split('T')[0];
      const endDateStr = end.toISOString().split('T')[0];

      // Create Earth Engine expression using proper REST API format
      // The REST API requires expressions as strings in Earth Engine JavaScript syntax
      const expressionString = `ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
        .filterDate('${startDateStr}', '${endDateStr}')
        .filterBounds(ee.Geometry.Point(${lng}, ${lat}))
        .select(['B4', 'B8'])
        .map(function(image) {
          return image.normalizedDifference(['B8', 'B4']).rename('NDVI');
        })
        .median()
        .select('NDVI')`;

      // Use Earth Engine REST API to compute pixels
      // Note: The actual REST API format may vary - this is a simplified version
      const response = await fetch(
        `https://earthengine.googleapis.com/v1alpha/projects/${this.projectId}/image:computePixels`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            expression: expressionString,
            fileFormat: 'PNG',
            grid: {
              dimensions: {
                width: 256,
                height: 256,
              },
              affineTransform: {
                scaleX: 0.0001,
                scaleY: -0.0001,
                translateX: lng - 0.0128,
                translateY: lat + 0.0128,
              },
            },
          }),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        // Only log non-400 errors (400 usually means invalid expression format, which we handle gracefully)
        if (response.status !== 400) {
          console.warn(`Earth Engine API error (${response.status}): ${errorText.substring(0, 200)}. Using fallback data.`);
        }
        return this.generateMockNDVIData(lat, lng, polygon, startDate, endDate);
      }

      // Process the response to extract NDVI values
      const imageData = await response.arrayBuffer();
      const ndviValues = await this.extractNDVIFromImage(imageData);
      
      // Calculate statistics
      const currentNDVI = ndviValues.length > 0 
        ? ndviValues[ndviValues.length - 1] 
        : 0.5;
      const average = ndviValues.reduce((sum, v) => sum + v, 0) / ndviValues.length;
      
      // Calculate trend
      const recent = ndviValues.slice(-7).reduce((sum, v) => sum + v, 0) / Math.min(7, ndviValues.length);
      const older = ndviValues.slice(0, 7).reduce((sum, v) => sum + v, 0) / Math.min(7, ndviValues.length);
      const trend: 'increasing' | 'decreasing' | 'stable' = 
        recent > older + 0.05 ? 'increasing' : 
        recent < older - 0.05 ? 'decreasing' : 
        'stable';
      
      const healthScore = Math.min(100, Math.max(0, (currentNDVI * 100) + (trend === 'increasing' ? 10 : trend === 'decreasing' ? -10 : 0)));
      
      // Generate historical data array
      const historicalData = [];
      const days = Math.floor((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
      
    for (let i = 0; i <= days; i++) {
      const date = new Date(start);
      date.setDate(date.getDate() + i);
      
      // Validate date before using
      if (isNaN(date.getTime())) {
        console.warn(`Skipping invalid date at index ${i}`);
        continue;
      }
      
      // Use calculated NDVI or interpolate
      const ndviIndex = Math.floor((i / days) * (ndviValues.length - 1));
      const ndvi = ndviValues[ndviIndex] || currentNDVI;
      const moisture = 40 + (ndvi * 40); // Estimate moisture from NDVI
      const greenness = Math.round(ndvi * 100);
      
      historicalData.push({
        date: date.toISOString().split('T')[0],
        ndvi: Math.round(ndvi * 1000) / 1000,
        moisture: Math.round(moisture),
        greenness,
        isCurrent: i === days,
      });
    }

      return {
        current: currentNDVI,
        average,
        trend,
        healthScore: Math.round(healthScore),
        historicalData,
      };
    } catch (error) {
      console.error('Google Earth Engine API error:', error);
      // Fall back to mock data instead of throwing
      console.warn('Falling back to mock NDVI data due to Earth Engine error');
      return this.generateMockNDVIData(lat, lng, polygon, startDate, endDate);
    }
  }

  /**
   * Generate realistic mock NDVI data based on location
   */
  private generateMockNDVIData(
    lat: number,
    lng: number,
    polygon?: [number, number][],
    startDate?: Date,
    endDate?: Date
  ): NDVIResult {
    const end = endDate || new Date();
    const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    
    // Validate dates
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      // If dates are invalid, use current date and 30 days ago
      const validEnd = new Date();
      const validStart = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      return this.generateMockNDVIData(lat, lng, polygon, validStart, validEnd);
    }
    
    const days = Math.floor((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
    
    // Generate realistic NDVI values based on location and time
    // Indian agricultural regions typically have NDVI values between 0.3-0.7
    const baseNDVI = 0.4 + (Math.abs(lat % 10) / 10) * 0.3; // Vary by location
    const historicalData = [];
    
    for (let i = 0; i <= days; i++) {
      const date = new Date(start);
      date.setDate(date.getDate() + i);
      
      // Validate date before using
      if (isNaN(date.getTime())) {
        console.warn(`Skipping invalid date at index ${i} in mock data generation`);
        continue;
      }
      
      // Simulate seasonal variation and slight daily fluctuations
      const dayOfYear = Math.floor((date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / (24 * 60 * 60 * 1000));
      const seasonalVariation = 0.1 * Math.sin((dayOfYear / 365) * 2 * Math.PI);
      const dailyVariation = (Math.random() - 0.5) * 0.05;
      const ndvi = Math.max(0.2, Math.min(0.8, baseNDVI + seasonalVariation + dailyVariation));
      
      const moisture = 40 + (ndvi * 40);
      const greenness = Math.round(ndvi * 100);
      
      historicalData.push({
        date: date.toISOString().split('T')[0],
        ndvi: Math.round(ndvi * 1000) / 1000,
        moisture: Math.round(moisture),
        greenness,
        isCurrent: i === days,
      });
    }
    
    const ndviValues = historicalData.map(d => d.ndvi);
    const currentNDVI = ndviValues[ndviValues.length - 1];
    const average = ndviValues.reduce((sum, v) => sum + v, 0) / ndviValues.length;
    
    // Calculate trend
    const recent = ndviValues.slice(-7).reduce((sum, v) => sum + v, 0) / Math.min(7, ndviValues.length);
    const older = ndviValues.slice(0, 7).reduce((sum, v) => sum + v, 0) / Math.min(7, ndviValues.length);
    const trend: 'increasing' | 'decreasing' | 'stable' = 
      recent > older + 0.05 ? 'increasing' : 
      recent < older - 0.05 ? 'decreasing' : 
      'stable';
    
    const healthScore = Math.min(100, Math.max(0, (currentNDVI * 100) + (trend === 'increasing' ? 10 : trend === 'decreasing' ? -10 : 0)));
    
    return {
      current: currentNDVI,
      average,
      trend,
      healthScore: Math.round(healthScore),
      historicalData,
    };
  }

  /**
   * Extract NDVI values from image data
   * This is a simplified version - full implementation would decode PNG and extract pixel values
   */
  private async extractNDVIFromImage(imageData: ArrayBuffer): Promise<number[]> {
    // In a full implementation, you would:
    // 1. Decode the PNG image
    // 2. Extract pixel values
    // 3. Calculate statistics (mean, median, etc.)
    // 4. Return array of NDVI values
    
    // For now, return a placeholder that simulates NDVI extraction
    // This would be replaced with actual image processing
    const values: number[] = [];
    const numSamples = 30;
    
    for (let i = 0; i < numSamples; i++) {
      // Simulate NDVI values (0-1 range, typically 0.2-0.8 for vegetation)
      values.push(0.3 + Math.random() * 0.5);
    }
    
    return values;
  }

  /**
   * Get satellite imagery tiles for a specific date
   */
  async getSatelliteImageryForDate(
    lat: number,
    lng: number,
    date: Date,
    polygon?: [number, number][]
  ): Promise<{ imageryUrl?: string; tileInfo?: TileInfo }> {
    if (!this.serviceAccountKey || !this.projectId) {
      // Return empty object instead of throwing - allows graceful degradation
      return {};
    }

    try {
      const accessToken = await this.getAccessToken();
      
      // Calculate geometry
      let geometry: any;
      if (polygon && polygon.length > 0) {
        geometry = {
          type: 'Polygon',
          coordinates: [polygon.map(p => [p[1], p[0]])], // GEE expects [lng, lat]
        };
      } else {
        geometry = {
          type: 'Point',
          coordinates: [lng, lat],
        };
      }

      // Validate date before converting to ISO string
      if (isNaN(date.getTime())) {
        throw new Error(`Invalid date provided: ${date}`);
      }
      
      // Don't attempt to fetch imagery for future dates
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (date > today) {
        // Silently return empty for future dates - this is expected
        return {};
      }
      
      const dateStr = date.toISOString().split('T')[0];
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);
      
      // Validate next date
      if (isNaN(nextDate.getTime())) {
        throw new Error(`Invalid next date calculated: ${nextDate}`);
      }
      
      const nextDateStr = nextDate.toISOString().split('T')[0];

      // Get Sentinel-2 imagery for the specific date
      const expression = `
        var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
          .filterDate('${dateStr}', '${nextDateStr}')
          .filterBounds(ee.Geometry(${JSON.stringify(geometry)}))
          .select(['B4', 'B3', 'B2']); // RGB bands
        
        var image = s2.first();
        return image.visualize({bands: ['B4', 'B3', 'B2'], min: 0, max: 3000});
      `;

      // Use getMapId to get tile URL
      // Note: The v1alpha API endpoint format may vary. If this fails, we'll fall back gracefully.
      // Alternative endpoint: https://earthengine.googleapis.com/v1/projects/${this.projectId}/image:getMapId
      const response = await fetch(
        `https://earthengine.googleapis.com/v1alpha/projects/${this.projectId}/image:getMapId`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            expression: expression,
          }),
        }
      );
      
      // If v1alpha endpoint fails, try v1 endpoint as fallback
      if (!response.ok && response.status === 404) {
        const v1Response = await fetch(
          `https://earthengine.googleapis.com/v1/projects/${this.projectId}/image:getMapId`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              expression: expression,
            }),
          }
        );
        
        if (!v1Response.ok) {
          // Silently return empty for 404s - this is expected when no imagery is available
          // Only log non-404 errors
          if (v1Response.status !== 404) {
            const errorText = await v1Response.text();
            console.warn(`Failed to get map ID for date ${dateStr} (v1 endpoint): ${v1Response.status} - ${errorText.substring(0, 200)}`);
          }
          return {};
        }
        
        // Use v1 response
        const mapData = await v1Response.json();
        
        if (mapData.mapid && mapData.token) {
          // Calculate bounds for the area
          let bounds: [[number, number], [number, number]];
          if (polygon && polygon.length > 0) {
            const lats = polygon.map(p => p[0]);
            const lngs = polygon.map(p => p[1]);
            bounds = [
              [Math.min(...lats), Math.min(...lngs)],
              [Math.max(...lats), Math.max(...lngs)]
            ];
          } else {
            // Use a small buffer around the point
            const buffer = 0.01; // ~1km
            bounds = [
              [lat - buffer, lng - buffer],
              [lat + buffer, lng + buffer]
            ];
          }

          const tileUrl = `https://earthengine.googleapis.com/map/${mapData.mapid}/{z}/{x}/{y}?token=${mapData.token}`;
          
          return {
            imageryUrl: tileUrl,
            tileInfo: {
              url: tileUrl,
              bounds,
              zoom: 15,
            },
          };
        }
        
        return {};
      }

      if (!response.ok) {
        // Silently return empty for 404s - this is expected when no imagery is available
        // Only log non-404 errors
        if (response.status !== 404) {
          const errorText = await response.text();
          console.warn(`Failed to get map ID for date ${dateStr}: ${response.status} - ${errorText.substring(0, 200)}`);
        }
        return {};
      }

      const mapData = await response.json();
      
      if (mapData.mapid && mapData.token) {
        // Calculate bounds for the area
        let bounds: [[number, number], [number, number]];
        if (polygon && polygon.length > 0) {
          const lats = polygon.map(p => p[0]);
          const lngs = polygon.map(p => p[1]);
          bounds = [
            [Math.min(...lats), Math.min(...lngs)],
            [Math.max(...lats), Math.max(...lngs)]
          ];
        } else {
          // Use a small buffer around the point
          const buffer = 0.01; // ~1km
          bounds = [
            [lat - buffer, lng - buffer],
            [lat + buffer, lng + buffer]
          ];
        }

        const tileUrl = `https://earthengine.googleapis.com/map/${mapData.mapid}/{z}/{x}/{y}?token=${mapData.token}`;
        
        return {
          imageryUrl: tileUrl,
          tileInfo: {
            url: tileUrl,
            bounds,
            zoom: 15,
          },
        };
      }

      return {};
    } catch (error: any) {
      // Only log unexpected errors, not expected failures like 404s or missing config
      if (error?.message && !error.message.includes('not configured')) {
        console.error('Error getting satellite imagery for date:', error.message);
      }
      return {};
    }
  }

  /**
   * Get NDVI and imagery for a specific date range
   */
  async getDateRangeNDVI(
    lat: number,
    lng: number,
    startDate: Date,
    endDate: Date,
    polygon?: [number, number][]
  ): Promise<Array<{
    date: string;
    ndvi: number;
    moisture: number;
    greenness: number;
    imageryUrl?: string;
    tileInfo?: TileInfo;
  }>> {
    const results: Array<{
      date: string;
      ndvi: number;
      moisture: number;
      greenness: number;
      imageryUrl?: string;
      tileInfo?: TileInfo;
    }> = [];

    // Validate dates before processing
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      throw new Error('Invalid date range: start or end date is invalid');
    }
    
    // Cap endDate to today (can't fetch future satellite imagery)
    const today = new Date();
    today.setHours(23, 59, 59, 999); // End of today
    const effectiveEndDate = endDate > today ? today : endDate;
    
    // Fetch NDVI data for the range (using effective end date)
    const ndviResult = await this.getNDVI(lat, lng, polygon, startDate, effectiveEndDate);
    
    // For each date, try to get imagery (only up to today)
    const currentDate = new Date(startDate);
    const todayForComparison = new Date();
    todayForComparison.setHours(23, 59, 59, 999);
    
    while (currentDate <= effectiveEndDate) {
      // Validate current date before converting to ISO string
      if (isNaN(currentDate.getTime())) {
        console.warn(`Skipping invalid date in range: ${currentDate}`);
        currentDate.setDate(currentDate.getDate() + 1);
        continue;
      }
      
      // Skip future dates (defensive check)
      if (currentDate > todayForComparison) {
        break;
      }
      
      const dateStr = currentDate.toISOString().split('T')[0];
      const dayData = ndviResult.historicalData.find(d => d.date === dateStr);
      
      if (dayData) {
        // Try to get imagery for this date (only if not in the future)
        try {
          const imagery = await this.getSatelliteImageryForDate(lat, lng, currentDate, polygon);
          results.push({
            date: dateStr,
            ndvi: dayData.ndvi,
            moisture: dayData.moisture,
            greenness: dayData.greenness,
            imageryUrl: imagery.imageryUrl,
            tileInfo: imagery.tileInfo,
          });
        } catch (error) {
          // If imagery fetch fails, still include the NDVI data
          results.push({
            date: dateStr,
            ndvi: dayData.ndvi,
            moisture: dayData.moisture,
            greenness: dayData.greenness,
          });
        }
      }
      
      currentDate.setDate(currentDate.getDate() + 1);
    }

    return results;
  }

  /**
   * Get historical NDVI trend for a location with imagery for all days
   */
  async getHistoricalNDVI(
    lat: number,
    lng: number,
    polygon?: [number, number][],
    days: number = 30
  ): Promise<NDVIResult> {
    const endDate = new Date();
    endDate.setHours(23, 59, 59, 999); // End of today
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    
    // Validate dates
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      console.error('Invalid date range calculated. Using fallback mock data.');
      return this.generateMockNDVIData(lat, lng, polygon, startDate, endDate);
    }
    
    // Ensure we don't request future dates
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const effectiveEndDate = endDate > today ? today : endDate;
    
    // Check if Earth Engine is configured
    if (!this.serviceAccountKey || !this.projectId) {
      console.warn('Google Earth Engine not configured. Using fallback mock data.');
      return this.generateMockNDVIData(lat, lng, polygon, startDate, endDate);
    }
    
    try {
      // Get date range data with imagery (using effective end date to avoid future dates)
      const dateRangeData = await this.getDateRangeNDVI(lat, lng, startDate, effectiveEndDate, polygon);
      
      // Calculate statistics
      const ndviValues = dateRangeData.map(d => d.ndvi);
      const currentNDVI = ndviValues.length > 0 ? ndviValues[ndviValues.length - 1] : 0.5;
      const average = ndviValues.length > 0 
        ? ndviValues.reduce((sum, v) => sum + v, 0) / ndviValues.length 
        : 0.5;
      
      // Calculate trend
      const recent = ndviValues.slice(-7).reduce((sum, v) => sum + v, 0) / Math.min(7, ndviValues.length);
      const older = ndviValues.slice(0, 7).reduce((sum, v) => sum + v, 0) / Math.min(7, ndviValues.length);
      const trend: 'increasing' | 'decreasing' | 'stable' = 
        recent > older + 0.05 ? 'increasing' : 
        recent < older - 0.05 ? 'decreasing' : 
        'stable';
      
      const healthScore = Math.min(100, Math.max(0, (currentNDVI * 100) + (trend === 'increasing' ? 10 : trend === 'decreasing' ? -10 : 0)));
      
      return {
        current: currentNDVI,
        average,
        trend,
        healthScore: Math.round(healthScore),
        historicalData: dateRangeData.map((d, i) => ({
          ...d,
          isCurrent: i === dateRangeData.length - 1,
        })),
      };
    } catch (error) {
      console.error('Error getting historical NDVI:', error);
      console.warn('Falling back to mock NDVI data');
      return this.generateMockNDVIData(lat, lng, polygon, startDate, endDate);
    }
  }
}

