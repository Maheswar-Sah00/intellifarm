"use client";

import { useEffect, useState, useRef } from "react";
import { Loader2, CheckCircle2, Cloud, Droplets, MapPin, TrendingUp, Satellite } from "lucide-react";
import { DataSummaryCard } from "./DataSummaryCard";
import { weatherAPI, satelliteAPI } from "@/lib/api/client";
import type { WeatherForecast, NDVITrend } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface LocationDataLoaderProps {
  location: { lat: number; lng: number; polygon?: [number, number][] };
  onDataLoaded: (data: {
    weatherData: WeatherForecast[];
    ndviTrend: NDVITrend | null;
  }) => void;
}

type FetchStatus = {
  weather: 'loading' | 'success' | 'error';
  satellite: 'loading' | 'success' | 'error';
};

export function LocationDataLoader({ location, onDataLoaded }: LocationDataLoaderProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchStatus, setFetchStatus] = useState<FetchStatus>({
    weather: 'loading',
    satellite: 'loading',
  });
  const [data, setData] = useState<{
    weatherData: WeatherForecast[];
    ndviTrend: NDVITrend | null;
  } | null>(null);
  const [dataSources, setDataSources] = useState<{
    weather: string | null;
    satellite: string | null;
  }>({
    weather: null,
    satellite: null,
  });
  
  // Use refs to track if data has been loaded to prevent re-fetching
  const hasLoadedRef = useRef(false);
  const locationKeyRef = useRef<string>('');
  const callbackCalledRef = useRef(false);

  useEffect(() => {
    if (!location || !location.lat || !location.lng) return;
    
    // Create a unique key for this location to detect changes
    const locationKey = `${location.lat.toFixed(6)}-${location.lng.toFixed(6)}-${location.polygon ? location.polygon.length : 'point'}`;
    
    // Only fetch if location changed or data hasn't been loaded yet
    if (hasLoadedRef.current && locationKeyRef.current === locationKey) {
      // Data already loaded for this location, just show it
      setLoading(false);
      return;
    }

    // Reset refs for new location
    hasLoadedRef.current = false;
    callbackCalledRef.current = false;
    
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      setFetchStatus({
        weather: 'loading',
        satellite: 'loading',
      });

      try {
        // If polygon is provided, use it for more accurate satellite data
        const polygonParam = location.polygon ? JSON.stringify(location.polygon) : undefined;
        
        // Fetch data sequentially to show progress
        setFetchStatus(prev => ({ ...prev, weather: 'loading' }));
        const currentWeather = await weatherAPI.getCurrentWeather(location.lat, location.lng).catch(() => null);
        const weatherForecast = await weatherAPI.getWeatherForecast(location.lat, location.lng, 7);
        // Extract data source from weather data (check first item for dataSource)
        const weatherSource = weatherForecast[0]?.dataSource || currentWeather?.dataSource || 'Mock Data';
        setDataSources(prev => ({ ...prev, weather: weatherSource }));
        setFetchStatus(prev => ({ ...prev, weather: 'success' }));
        
        setFetchStatus(prev => ({ ...prev, satellite: 'loading' }));
        // Handle NDVI errors gracefully - use null if it fails (backend will return mock data as fallback)
        const ndviTrend = await satelliteAPI.getNDVITrend(location.lat, location.lng, polygonParam).catch((err) => {
          console.warn('NDVI trend fetch failed, using fallback:', err);
          return null;
        });
        setDataSources(prev => ({ ...prev, satellite: ndviTrend?.dataSource || 'Mock Data' }));
        setFetchStatus(prev => ({ ...prev, satellite: ndviTrend ? 'success' : 'error' }));
        
        // Use current weather if available, otherwise use first forecast entry (today)
        // Combine with remaining forecast days
        const weatherData: WeatherForecast[] = currentWeather 
          ? [currentWeather, ...weatherForecast.slice(1)] 
          : weatherForecast;

        const fetchedData = {
          weatherData,
          ndviTrend: ndviTrend || null, // Allow null NDVI trend to not block onboarding
        };

        setData(fetchedData);
        
        // Mark as loaded and update location key BEFORE calling callback
        // This prevents re-fetching if callback causes a re-render
        hasLoadedRef.current = true;
        locationKeyRef.current = locationKey;
        
        // Call callback only once per location
        if (!callbackCalledRef.current) {
          callbackCalledRef.current = true;
          onDataLoaded(fetchedData);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch data");
        setFetchStatus({
          weather: 'error',
          satellite: 'error',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    // onDataLoaded is memoized with useCallback, so it's stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.lat, location.lng, location.polygon?.length]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col items-center justify-center py-8 space-y-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <div className="text-center space-y-2">
            <p className="font-medium text-lg">Fetching real-time farm data...</p>
            <p className="text-sm text-muted-foreground">
              Analyzing real-time weather conditions, soil, and satellite imagery for your land area
            </p>
          </div>
        </div>

        {/* Progress indicators */}
        <div className="grid gap-3 md:grid-cols-2">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Cloud className="h-5 w-5 text-blue-500" />
                  <div>
                    <p className="font-medium text-sm">Weather Data</p>
                    <p className="text-xs text-muted-foreground">Current conditions & 7-day forecast</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {fetchStatus.weather === 'loading' && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
                  {fetchStatus.weather === 'success' && <CheckCircle2 className="h-5 w-5 text-green-500" />}
                  {fetchStatus.weather === 'error' && <Badge variant="destructive">Error</Badge>}
                  {fetchStatus.weather === 'success' && dataSources.weather && (
                    <Badge 
                      variant={dataSources.weather === 'Mock Data' ? 'secondary' : 'default'} 
                      className="text-xs"
                    >
                      {dataSources.weather === 'Mock Data' ? '⚠ Mock' : `✓ ${dataSources.weather}`}
                    </Badge>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Satellite className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="font-medium text-sm">Satellite Imagery</p>
                    <p className="text-xs text-muted-foreground">NDVI, moisture, and crop health</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {fetchStatus.satellite === 'loading' && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
                  {fetchStatus.satellite === 'success' && <CheckCircle2 className="h-5 w-5 text-green-500" />}
                  {fetchStatus.satellite === 'error' && <Badge variant="destructive">Error</Badge>}
                  {fetchStatus.satellite === 'success' && dataSources.satellite && (
                    <Badge 
                      variant={dataSources.satellite === 'Mock Data' ? 'secondary' : 'default'} 
                      className="text-xs"
                    >
                      {dataSources.satellite === 'Mock Data' ? '⚠ Mock' : `✓ ${dataSources.satellite}`}
                    </Badge>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 border border-red-200 rounded-lg bg-red-50">
        <p className="text-sm text-red-600 font-medium">Error: {error}</p>
        <p className="text-xs text-red-500 mt-1">Please try selecting the location again.</p>
      </div>
    );
  }

  // If data is already loaded for this location, show it even if loading state is false
  if (!data && !loading && hasLoadedRef.current) {
    // Data was loaded but component re-rendered - show a message
    return (
      <div className="p-4 border border-blue-200 rounded-lg bg-blue-50">
        <p className="text-sm text-blue-600">Data is being prepared...</p>
      </div>
    );
  }
  
  if (!data) {
    return null;
  }

  // Show detailed fetched data
  const currentWeather = data.weatherData[0];
  const avgTemp = data.weatherData.reduce((sum, w) => sum + w.temperature, 0) / data.weatherData.length;
  const totalRainfall = data.weatherData.reduce((sum, w) => sum + w.rainfall, 0);

  return (
    <div className="space-y-6">
      <div className="text-center p-4 bg-green-50 border border-green-200 rounded-lg">
        <div className="flex items-center justify-center gap-2 mb-2">
          <CheckCircle2 className="h-6 w-6 text-green-600" />
          <p className="text-lg font-semibold text-green-700">Data fetched successfully!</p>
        </div>
        <p className="text-sm text-muted-foreground">
          Location: {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
          {location.polygon && (
            <span className="block mt-1">Land area: {location.polygon.length - 1} boundary points marked</span>
          )}
        </p>
      </div>

      {/* Data Source Summary */}
      <Card className="border-2">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <span>📊 Data Sources</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="flex items-center justify-between p-2 bg-muted/50 rounded">
              <div className="flex items-center gap-2">
                <Cloud className="h-4 w-4 text-blue-500" />
                <span className="text-sm font-medium">Weather</span>
              </div>
              {dataSources.weather && (
                <Badge 
                  variant={dataSources.weather === 'Mock Data' ? 'secondary' : 'default'} 
                  className="text-xs"
                >
                  {dataSources.weather === 'Mock Data' ? '⚠ Mock' : `✓ ${dataSources.weather}`}
                </Badge>
              )}
            </div>
            <div className="flex items-center justify-between p-2 bg-muted/50 rounded">
              <div className="flex items-center gap-2">
                <Satellite className="h-4 w-4 text-green-500" />
                <span className="text-sm font-medium">Satellite</span>
              </div>
              {dataSources.satellite && (
                <Badge 
                  variant={dataSources.satellite === 'Mock Data' ? 'secondary' : 'default'} 
                  className="text-xs"
                >
                  {dataSources.satellite === 'Mock Data' ? '⚠ Mock' : `✓ ${dataSources.satellite}`}
                </Badge>
              )}
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            <strong>Legend:</strong> ✓ = Real-time API data | ⚠ = Mock/Calculated data
          </p>
        </CardContent>
      </Card>

      {/* Detailed Data Display */}
      <div className="space-y-4">
        <h3 className="font-semibold text-lg">Fetched Data Summary</h3>
        
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Cloud className="h-4 w-4 text-blue-500" />
                Current Weather
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Temperature</span>
                <span className="font-semibold">{currentWeather.temperature.toFixed(1)}°C</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rainfall (Today)</span>
                <span className="font-semibold">{currentWeather.rainfall.toFixed(1)}mm</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Humidity</span>
                <span className="font-semibold">{currentWeather.humidity.toFixed(0)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Wind Speed</span>
                <span className="font-semibold">{currentWeather.windSpeed.toFixed(1)} m/s</span>
              </div>
              <div className="flex gap-2 mt-2 flex-wrap">
                {currentWeather.isCurrent && (
                  <Badge variant="outline" className="w-fit">
                    <span className="text-xs">✓ Live Data</span>
                  </Badge>
                )}
                {currentWeather.dataSource && (
                  <Badge 
                    variant={currentWeather.dataSource === 'Mock Data' ? 'secondary' : 'default'} 
                    className="w-fit"
                  >
                    <span className="text-xs">
                      {currentWeather.dataSource === 'Mock Data' ? '⚠ Mock' : `✓ ${currentWeather.dataSource}`}
                    </span>
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Cloud className="h-4 w-4 text-blue-500" />
                7-Day Forecast
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Avg Temperature</span>
                <span className="font-semibold">{avgTemp.toFixed(1)}°C</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Rainfall</span>
                <span className="font-semibold">{totalRainfall.toFixed(1)}mm</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Forecast Days</span>
                <span className="font-semibold">{data.weatherData.length} days</span>
              </div>
              {data.weatherData[0]?.dataSource && (
                <Badge 
                  variant={data.weatherData[0].dataSource === 'Mock Data' ? 'secondary' : 'default'} 
                  className="w-fit mt-2"
                >
                  <span className="text-xs">
                    {data.weatherData[0].dataSource === 'Mock Data' ? '⚠ Mock' : `✓ ${data.weatherData[0].dataSource}`}
                  </span>
                </Badge>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Satellite className="h-4 w-4 text-green-500" />
                Satellite Data (NDVI)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {data.ndviTrend ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Current NDVI</span>
                    <span className="font-semibold">{data.ndviTrend.current.toFixed(3)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Average NDVI</span>
                    <span className="font-semibold">{data.ndviTrend.average.toFixed(3)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Trend</span>
                    <span
                      className={`font-semibold ${
                        data.ndviTrend.trend === "increasing"
                          ? "text-green-600"
                          : data.ndviTrend.trend === "decreasing"
                            ? "text-red-600"
                            : "text-yellow-600"
                      }`}
                    >
                      {data.ndviTrend.trend === "increasing"
                        ? "↑ Increasing"
                        : data.ndviTrend.trend === "decreasing"
                          ? "↓ Decreasing"
                          : "→ Stable"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Health Score</span>
                    <span className="font-semibold">{data.ndviTrend.healthScore}/100</span>
                  </div>
                  {data.ndviTrend.historicalData && data.ndviTrend.historicalData.length > 0 && (
                    <div className="flex justify-between mt-2">
                      <span className="text-muted-foreground">Historical Data Points</span>
                      <span className="font-semibold">{data.ndviTrend.historicalData.length} days</span>
                    </div>
                  )}
                  {data.ndviTrend.dataSource && (
                    <Badge 
                      variant={data.ndviTrend.dataSource === 'Mock Data' ? 'secondary' : 'default'} 
                      className="w-fit mt-2"
                    >
                      <span className="text-xs">
                        {data.ndviTrend.dataSource === 'Mock Data' ? '⚠ Mock' : `✓ ${data.ndviTrend.dataSource}`}
                      </span>
                    </Badge>
                  )}
                </>
              ) : (
                <div className="text-sm text-muted-foreground">
                  NDVI data unavailable. Please try selecting the location again.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Summary Card */}
      <div className="mt-6">
        <DataSummaryCard
          weatherData={data.weatherData}
          soilData={data.soilData}
          ndviTrend={data.ndviTrend}
        />
      </div>
    </div>
  );
}
