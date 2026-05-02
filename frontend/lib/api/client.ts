import type {
  Farm,
  Alert,
  Activity,
  ScheduledAction,
  WeatherData,
  WeatherForecast,
  SatelliteData,
  NDVITrend,
  MLResult,
  IrrigationData,
} from '@/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '';

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorData: any;
    try {
      errorData = await response.json();
    } catch {
      errorData = { error: `HTTP error! status: ${response.status}` };
    }
    
    // Create error with the most descriptive message available
    const errorMessage = errorData.message || errorData.error || errorData.detail || `HTTP error! status: ${response.status}`;
    const error = new Error(errorMessage);
    
    // Attach additional error details for better error handling
    (error as any).error = errorData.error;
    (error as any).message = errorMessage;
    (error as any).details = errorData.details;
    (error as any).code = errorData.code;
    (error as any).constraint = errorData.constraint;
    (error as any).status = response.status;
    (error as any).originalError = errorData;
    
    throw error;
  }

  return response.json();
}

// Helper for client-side API calls with Clerk token
// Components should pass getToken from useAuth().getToken
export async function apiRequestWithAuth<T>(
  endpoint: string,
  options: RequestInit = {},
  getToken?: () => Promise<string | null>
): Promise<T> {
  let token: string | null = null;
  if (getToken) {
    token = await getToken();
  }
  return apiRequest<T>(endpoint, options, token);
}

// Farms API
// Note: Clerk middleware automatically handles authentication for API routes
// The token is automatically included in requests by Clerk
export const farmsAPI = {
  getFarms: async (getToken?: () => Promise<string | null>): Promise<Farm[]> => {
    return apiRequestWithAuth<Farm[]>('/api/farms', {}, getToken);
  },

  getFarm: async (id: string, getToken?: () => Promise<string | null>): Promise<Farm> => {
    return apiRequestWithAuth<Farm>(`/api/farms/${id}`, {}, getToken);
  },

  createFarm: async (farm: Omit<Farm, 'id' | 'lastUpdated'>, getToken?: () => Promise<string | null>): Promise<Farm> => {
    return apiRequestWithAuth<Farm>('/api/farms', {
      method: 'POST',
      body: JSON.stringify(farm),
    }, getToken);
  },

  updateFarm: async (id: string, updates: Partial<Farm>, getToken?: () => Promise<string | null>): Promise<Farm> => {
    return apiRequestWithAuth<Farm>(`/api/farms/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }, getToken);
  },

  deleteFarm: async (id: string, getToken?: () => Promise<string | null>): Promise<void> => {
    await apiRequestWithAuth(`/api/farms/${id}`, {
      method: 'DELETE',
    }, getToken);
  },
};

// Alerts API
export const alertsAPI = {
  getAlerts: async (farmId?: string, getToken?: () => Promise<string | null>): Promise<Alert[]> => {
    const params = farmId ? `?farmId=${farmId}` : '';
    return apiRequestWithAuth<Alert[]>(`/api/alerts${params}`, {}, getToken);
  },

  getAlert: async (id: string, getToken?: () => Promise<string | null>): Promise<Alert> => {
    return apiRequestWithAuth<Alert>(`/api/alerts/${id}`, {}, getToken);
  },

  resolveAlert: async (id: string, note?: string, getToken?: () => Promise<string | null>): Promise<Alert> => {
    return apiRequestWithAuth<Alert>(`/api/alerts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ note }),
    }, getToken);
  },

  bulkResolve: async (ids: string[], note?: string, getToken?: () => Promise<string | null>): Promise<{ success: boolean; resolved: number }> => {
    return apiRequestWithAuth('/api/alerts/bulk', {
      method: 'POST',
      body: JSON.stringify({ ids, note }),
    }, getToken);
  },

  generateAlerts: async (
    farmId?: string,
    data?: {
      weatherData?: WeatherForecast[];
      ndviTrend?: NDVITrend;
      soilData?: SoilData;
      farmAnalysis?: any;
    },
    getToken?: () => Promise<string | null>
  ): Promise<{ alertsGenerated: number; alerts: Alert[]; farmsChecked?: number; totalAlertsGenerated?: number; results?: any[] }> => {
    if (data && farmId) {
      // POST with real-time data for specific farm
      return apiRequestWithAuth<{ alertsGenerated: number; alerts: Alert[] }>(
        '/api/alerts/generate',
        {
          method: 'POST',
          body: JSON.stringify({ farmId, ...data }),
        },
        getToken
      );
    } else {
      // GET for farm-specific or all farms
      const params = farmId ? `?farmId=${farmId}` : '';
      return apiRequestWithAuth<{ alertsGenerated: number; alerts: Alert[]; farmsChecked?: number; totalAlertsGenerated?: number; results?: any[] }>(
        `/api/alerts/generate${params}`,
        {},
        getToken
      );
    }
  },
};

// Photos API
export const photosAPI = {
  uploadPhoto: async (farmId: string, file: File, getToken?: () => Promise<string | null>): Promise<MLResult> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('farmId', farmId);

    const headers: HeadersInit = {};
    if (getToken) {
      const token = await getToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    const response = await fetch(`${API_BASE}/api/photos/upload`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Upload failed' }));
      throw new Error(error.error || 'Upload failed');
    }

    return response.json();
  },

  getMLResult: async (id: string, getToken?: () => Promise<string | null>): Promise<MLResult> => {
    return apiRequestWithAuth<MLResult>(`/api/photos/${id}`, {}, getToken);
  },
};

// Weather API
export const weatherAPI = {
  getWeatherData: async (farmId: string, days: number = 30, getToken?: () => Promise<string | null>): Promise<WeatherData[]> => {
    return apiRequestWithAuth<WeatherData[]>(`/api/weather?farmId=${farmId}&days=${days}`, {}, getToken);
  },

  getWeatherForecast: async (lat: number, lng: number, days: number = 7, getToken?: () => Promise<string | null>): Promise<WeatherForecast[]> => {
    return apiRequestWithAuth<WeatherForecast[]>(`/api/weather/forecast?lat=${lat}&lng=${lng}&days=${days}`, {}, getToken);
  },

  getCurrentWeather: async (lat: number, lng: number, getToken?: () => Promise<string | null>): Promise<WeatherForecast> => {
    return apiRequestWithAuth<WeatherForecast>(`/api/weather/current?lat=${lat}&lng=${lng}`, {}, getToken);
  },
};

// Satellite API
export const satelliteAPI = {
  getSatelliteData: async (farmId: string, days: number = 30, getToken?: () => Promise<string | null>): Promise<SatelliteData[]> => {
    return apiRequestWithAuth<SatelliteData[]>(`/api/satellite?farmId=${farmId}&days=${days}`, {}, getToken);
  },

  getSatelliteDataByLocation: async (lat: number, lng: number, days: number = 90, getToken?: () => Promise<string | null>): Promise<SatelliteData[]> => {
    return apiRequestWithAuth<SatelliteData[]>(`/api/satellite?lat=${lat}&lng=${lng}&days=${days}`, {}, getToken);
  },

  getNDVITrend: async (lat: number, lng: number, polygon?: string, days: number = 30, getToken?: () => Promise<string | null>): Promise<NDVITrend> => {
    let url = `/api/satellite/trend?lat=${lat}&lng=${lng}&days=${days}`;
    if (polygon) {
      url += `&polygon=${encodeURIComponent(polygon)}`;
    }
    return apiRequestWithAuth<NDVITrend>(url, {}, getToken);
  },

  getSatelliteDataForDate: async (lat: number, lng: number, date: string, polygon?: string, getToken?: () => Promise<string | null>): Promise<SatelliteData> => {
    let url = `/api/satellite/date?lat=${lat}&lng=${lng}&date=${date}`;
    if (polygon) {
      url += `&polygon=${encodeURIComponent(polygon)}`;
    }
    return apiRequestWithAuth<SatelliteData>(url, {}, getToken);
  },
};

// Activities API
export const activitiesAPI = {
  getActivities: async (farmId: string, getToken?: () => Promise<string | null>): Promise<Activity[]> => {
    return apiRequestWithAuth<Activity[]>(`/api/activities?farmId=${farmId}`, {}, getToken);
  },

  getActivity: async (id: string, getToken?: () => Promise<string | null>): Promise<Activity> => {
    return apiRequestWithAuth<Activity>(`/api/activities/${id}`, {}, getToken);
  },

  createActivity: async (activity: Omit<Activity, 'id' | 'timestamp'>, getToken?: () => Promise<string | null>): Promise<Activity> => {
    return apiRequestWithAuth<Activity>('/api/activities', {
      method: 'POST',
      body: JSON.stringify(activity),
    }, getToken);
  },

  updateActivity: async (id: string, updates: Partial<Activity>, getToken?: () => Promise<string | null>): Promise<Activity> => {
    return apiRequestWithAuth<Activity>(`/api/activities/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }, getToken);
  },

  deleteActivity: async (id: string, getToken?: () => Promise<string | null>): Promise<void> => {
    await apiRequestWithAuth(`/api/activities/${id}`, {
      method: 'DELETE',
    }, getToken);
  },
};

// Crop Recommendations API (Dataset-based)
export const cropRecommendationsAPI = {
  getRecommendations: async (params: {
    ph?: number;
    k?: number;
    p?: number;
    n?: number;
    zn?: number;
    s?: number;
    soilColor?: string;
    tempMin?: number;
    tempMax?: number;
    precipitation?: number;
    soilMoisture?: number;
  }): Promise<Array<{
    crop: string;
    score: number;
    reasons: string[];
    matchCount: number;
  }>> => {
    const searchParams = new URLSearchParams();
    if (params.ph !== undefined) searchParams.append('ph', params.ph.toString());
    if (params.k !== undefined) searchParams.append('k', params.k.toString());
    if (params.p !== undefined) searchParams.append('p', params.p.toString());
    if (params.n !== undefined) searchParams.append('n', params.n.toString());
    if (params.zn !== undefined) searchParams.append('zn', params.zn.toString());
    if (params.s !== undefined) searchParams.append('s', params.s.toString());
    if (params.soilColor) searchParams.append('soilColor', params.soilColor);
    if (params.tempMin !== undefined) searchParams.append('tempMin', params.tempMin.toString());
    if (params.tempMax !== undefined) searchParams.append('tempMax', params.tempMax.toString());
    if (params.precipitation !== undefined) searchParams.append('precipitation', params.precipitation.toString());
    if (params.soilMoisture !== undefined) searchParams.append('soilMoisture', params.soilMoisture.toString());
    
    const response = await apiRequest<{ recommendations: Array<{ crop: string; score: number; reasons: string[]; matchCount: number }> }>(
      `/api/crop-recommendations?${searchParams.toString()}`,
      { method: 'GET' }
    );
    return response.recommendations || [];
  },
};

// Scheduled Actions API
export const scheduledActionsAPI = {
  getScheduledActions: async (farmId: string, getToken?: () => Promise<string | null>): Promise<ScheduledAction[]> => {
    return apiRequestWithAuth<ScheduledAction[]>(`/api/scheduled-actions?farmId=${farmId}`, {}, getToken);
  },

  getScheduledAction: async (id: string, getToken?: () => Promise<string | null>): Promise<ScheduledAction> => {
    return apiRequestWithAuth<ScheduledAction>(`/api/scheduled-actions/${id}`, {}, getToken);
  },

  createScheduledAction: async (action: Omit<ScheduledAction, 'id' | 'createdAt'>, getToken?: () => Promise<string | null>): Promise<ScheduledAction> => {
    return apiRequestWithAuth<ScheduledAction>('/api/scheduled-actions', {
      method: 'POST',
      body: JSON.stringify(action),
    }, getToken);
  },

  updateScheduledAction: async (id: string, updates: Partial<ScheduledAction>, getToken?: () => Promise<string | null>): Promise<ScheduledAction> => {
    return apiRequestWithAuth<ScheduledAction>(`/api/scheduled-actions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }, getToken);
  },

  deleteScheduledAction: async (id: string, getToken?: () => Promise<string | null>): Promise<void> => {
    await apiRequestWithAuth(`/api/scheduled-actions/${id}`, {
      method: 'DELETE',
    }, getToken);
  },
};

// Irrigation API
export const irrigationAPI = {
  getIrrigationData: async (farmId?: string, getToken?: () => Promise<string | null>): Promise<IrrigationData[]> => {
    const params = farmId ? `?farmId=${farmId}` : '';
    return apiRequestWithAuth<IrrigationData[]>(`/api/irrigation${params}`, {}, getToken);
  },

  getIrrigationStats: async (getToken?: () => Promise<string | null>) => {
    return apiRequestWithAuth('/api/irrigation?stats=true', {}, getToken);
  },
};

