"use client";

import { useEffect, useState, useMemo } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { useUser, useAuth } from "@clerk/nextjs";
import { FarmHeader } from "@/components/dashboard/FarmHeader";
import { FarmMapView } from "@/components/dashboard/FarmMapView";
import { TimelineChart } from "@/components/dashboard/TimelineChart";
import { AlertsInbox } from "@/components/dashboard/AlertsInbox";
import { ActionCard } from "@/components/dashboard/ActionCard";
import { QuickStats } from "@/components/dashboard/QuickStats";
import { ActivityLog } from "@/components/dashboard/ActivityLog";
import { FarmChatbot } from "@/components/dashboard/FarmChatbot";
import { TimeBasedMonitoring } from "@/components/dashboard/TimeBasedMonitoring";
import { ComparisonView } from "@/components/dashboard/ComparisonView";
import { NDVIStats, NDVIModeSelector } from "@/components/dashboard/NDVIOverlay";
import { useRealtimeData } from "@/lib/hooks/useRealtimeData";
import { farmsAPI, alertsAPI, weatherAPI, satelliteAPI } from "@/lib/api/client";
import { CameraModal } from "@/components/photo/CameraModal";
import { LogActivityModal } from "@/components/activity/LogActivityModal";
import type { Farm, Alert, WeatherData, SatelliteData, NDVITrend } from "@/types";
import { Skeleton } from "@/components/ui/skeleton";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { addDays } from "date-fns";

export default function FarmDashboardPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { isSignedIn, isLoaded } = useUser();
  const { getToken } = useAuth();
  const farmId = params?.id as string;
  const action = searchParams?.get("action");

  const [farm, setFarm] = useState<Farm | null>(null);
  const [ndviTrend, setNdviTrend] = useState<NDVITrend | null>(null);
  const [ndviOverlayEnabled, setNdviOverlayEnabled] = useState(false);
  const [ndviMode, setNdviMode] = useState<"heatmap" | "grid">("heatmap");
  const [selectedDate, setSelectedDate] = useState<string | undefined>();
  const [previousDate, setPreviousDate] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [cameraOpen, setCameraOpen] = useState(action === "upload");
  const [activityOpen, setActivityOpen] = useState(action === "activity");
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push("/");
      return;
    }
  }, [isLoaded, isSignedIn, router]);

  useEffect(() => {
    if (!farmId || !isLoaded || !isSignedIn) return;

    const loadData = async () => {
      try {
        const token = await getToken();
        
        // Try to get farm from API first
        let farmData: Farm | null = null;
        try {
          farmData = await farmsAPI.getFarm(farmId, () => getToken());
        } catch (apiError: any) {
          // If API returns 404 (farm not found in database), check store
          // This handles the case where database doesn't exist but farm is in localStorage
          if (apiError?.message?.includes('404') || apiError?.message?.includes('not found')) {
            console.warn('Farm not found in API, checking store:', apiError);
            const storeFarm = useStore.getState().getFarm(farmId);
            if (storeFarm) {
              farmData = storeFarm;
              console.log('Found farm in store:', storeFarm);
            }
          } else {
            // For other errors, still check store as fallback
            console.warn('API error, checking store as fallback:', apiError);
            const storeFarm = useStore.getState().getFarm(farmId);
            if (storeFarm) {
              farmData = storeFarm;
              console.log('Found farm in store:', storeFarm);
            }
          }
        }
        
        if (!farmData) {
          console.error('Farm not found in API or store');
          setLoading(false);
          // Redirect back to farms list if farm not found
          router.push("/farms");
          return;
        }
        
        setFarm(farmData);
        
        // Fetch REAL-TIME data using farm location (not from database)
        const lat = farmData.location.lat;
        const lng = farmData.location.lng;
        const polygonParam = farmData.location.polygon 
          ? JSON.stringify(farmData.location.polygon) 
          : undefined;
        
        // Load real-time weather and satellite data (fetch 30 days)
        const [currentWeather, weatherForecast, ndviTrendData] = await Promise.all([
          weatherAPI.getCurrentWeather(lat, lng, () => getToken()).catch(() => null),
          weatherAPI.getWeatherForecast(lat, lng, 30, () => getToken()).catch(() => []),
          satelliteAPI.getNDVITrend(lat, lng, polygonParam, 30, () => getToken()).catch(() => null),
        ]);
        
        setNdviTrend(ndviTrendData);
        
        setLoading(false);
      } catch (error) {
        console.error('Failed to load farm data:', error);
        setLoading(false);
      }
    };

    loadData();
  }, [farmId, isLoaded, isSignedIn, getToken]);

  // Use real-time data hook
  const realtimeData = useRealtimeData({
    farmId,
    farm: farm!,
    getToken: () => getToken(),
    enabled: !loading && !!farm && isLoaded && isSignedIn,
  });

  // Fetch historical satellite data (at least 30 days)
  const [historicalSatelliteData, setHistoricalSatelliteData] = useState<SatelliteData[]>([]);
  
  useEffect(() => {
    if (!farm || !isLoaded || !isSignedIn) return;
    
    const fetchHistoricalData = async () => {
      try {
        const lat = farm.location.lat;
        const lng = farm.location.lng;
        
        // Fetch historical data from database (at least 30 days, prefer more if available)
        const historical = await satelliteAPI.getSatelliteDataByLocation(
          lat,
          lng,
          90, // Fetch up to 90 days, but we need at least 30
          () => getToken()
        );
        
        // Ensure we have at least 30 days of data
        if (historical.length < 30 && realtimeData.ndviTrend?.historicalData) {
          // Merge database data with NDVI trend data to ensure 30 days
          const trendDataMap = new Map(
            realtimeData.ndviTrend.historicalData.map(d => [d.date, d])
          );
          
          // Add any missing dates from NDVI trend
          const merged = [...historical];
          realtimeData.ndviTrend.historicalData.forEach((hist) => {
            if (!merged.find(d => d.date === hist.date)) {
              merged.push({
                date: hist.date,
                ndvi: hist.ndvi,
                moisture: hist.moisture || 50,
                greenness: hist.greenness || Math.round(hist.ndvi * 100),
                imageryUrl: hist.imageryUrl,
                tileInfo: hist.tileInfo,
              });
            }
          });
          
          setHistoricalSatelliteData(merged);
        } else {
          setHistoricalSatelliteData(historical);
        }
      } catch (error) {
        console.warn('Failed to fetch historical satellite data:', error);
        // Fallback to NDVI trend historical data
        if (realtimeData.ndviTrend?.historicalData) {
          const fallbackData = realtimeData.ndviTrend.historicalData.map((hist) => ({
            date: hist.date,
            ndvi: hist.ndvi,
            moisture: hist.moisture || 50,
            greenness: hist.greenness || Math.round(hist.ndvi * 100),
            imageryUrl: hist.imageryUrl,
            tileInfo: hist.tileInfo,
          }));
          setHistoricalSatelliteData(fallbackData);
        }
      }
    };
    
    fetchHistoricalData();
  }, [farm, isLoaded, isSignedIn, getToken, realtimeData.ndviTrend]);

  // Convert NDVI trend to satellite data format for timeline
  // Ensure we have at least 30 days of data
  const satelliteData = useMemo(() => {
    // Use historical data from database if available, otherwise use NDVI trend data
    if (historicalSatelliteData.length > 0) {
      const sorted = historicalSatelliteData.sort((a, b) => 
        new Date(a.date).getTime() - new Date(b.date).getTime()
      );
      
      // Ensure we have at least 30 days
      if (sorted.length >= 30) {
        return sorted;
      }
      
      // If less than 30 days, try to supplement with NDVI trend data
      if (realtimeData.ndviTrend?.historicalData) {
        const existingDates = new Set(sorted.map(d => d.date));
        const supplemented = [...sorted];
        
        realtimeData.ndviTrend.historicalData.forEach((hist) => {
          if (!existingDates.has(hist.date)) {
            supplemented.push({
              date: hist.date,
              ndvi: hist.ndvi,
              moisture: hist.moisture || 50,
              greenness: hist.greenness || Math.round(hist.ndvi * 100),
              imageryUrl: hist.imageryUrl,
              tileInfo: hist.tileInfo,
            });
            existingDates.add(hist.date);
          }
        });
        
        return supplemented.sort((a, b) => 
          new Date(a.date).getTime() - new Date(b.date).getTime()
        );
      }
      
      return sorted;
    }
    
    // Fallback to NDVI trend historical data
    const data: SatelliteData[] = [];
    if (realtimeData.ndviTrend) {
      // Add historical data if available
      if (realtimeData.ndviTrend.historicalData && realtimeData.ndviTrend.historicalData.length > 0) {
        realtimeData.ndviTrend.historicalData.forEach((hist) => {
          data.push({
            date: hist.date,
            ndvi: hist.ndvi,
            moisture: hist.moisture || 50,
            greenness: hist.greenness || Math.round(hist.ndvi * 100),
            imageryUrl: hist.imageryUrl,
            tileInfo: hist.tileInfo,
          });
        });
      } else {
        // Add current NDVI data as fallback
        data.push({
          date: new Date().toISOString().split('T')[0],
          ndvi: realtimeData.ndviTrend.current,
          moisture: 50,
          greenness: Math.round(realtimeData.ndviTrend.current * 100),
        });
      }
    }
    return data;
  }, [realtimeData.ndviTrend, historicalSatelliteData]);

  // Get NDVI trend for selected date (or current if no date selected)
  const ndviTrendForDate = useMemo(() => {
    if (!realtimeData.ndviTrend) return null;
    
    if (selectedDate) {
      // Find satellite data for selected date
      const dateData = satelliteData.find((d) => d.date === selectedDate);
      
      if (dateData) {
        // Create a modified NDVI trend for the selected date
        const historicalData = satelliteData.filter((d) => 
          new Date(d.date).getTime() <= new Date(selectedDate).getTime()
        );
        
        // Calculate average and trend for historical data up to selected date
        const avg = historicalData.length > 0
          ? historicalData.reduce((sum, d) => sum + d.ndvi, 0) / historicalData.length
          : dateData.ndvi;
        
        const recent = historicalData.slice(-7).reduce((sum, d) => sum + d.ndvi, 0) / Math.min(7, historicalData.length);
        const older = historicalData.slice(0, 7).reduce((sum, d) => sum + d.ndvi, 0) / Math.min(7, historicalData.length);
        const trend = recent > older + 0.05 ? 'increasing' : recent < older - 0.05 ? 'decreasing' : 'stable';
        
        return {
          current: dateData.ndvi,
          average: avg,
          trend: trend as 'increasing' | 'decreasing' | 'stable',
          healthScore: Math.round(dateData.ndvi * 100),
          historicalData: historicalData.map(d => ({
            date: d.date,
            ndvi: d.ndvi,
            moisture: d.moisture,
            greenness: d.greenness,
          })),
        };
      }
    }
    
    return realtimeData.ndviTrend;
  }, [selectedDate, realtimeData.ndviTrend, satelliteData]);

  // Get current and previous satellite data for comparison
  const currentSatelliteData = useMemo(() => {
    if (!selectedDate && satelliteData.length > 0) {
      return satelliteData[satelliteData.length - 1];
    }
    return selectedDate ? satelliteData.find((d) => d.date === selectedDate) || null : null;
  }, [selectedDate, satelliteData]);

  const previousSatelliteData = useMemo(() => {
    if (!previousDate) return null;
    return satelliteData.find((d) => d.date === previousDate) || null;
  }, [previousDate, satelliteData]);

  // Available dates for timeline
  const availableDates = useMemo(() => {
    return Array.from(new Set(satelliteData.map((d) => d.date))).sort(
      (a, b) => new Date(a).getTime() - new Date(b).getTime()
    );
  }, [satelliteData]);

  // Set initial selected date to latest when data is available
  useEffect(() => {
    if (availableDates.length > 0) {
      // Always set to the latest date when data first loads or when dates change
      const latestDate = availableDates[availableDates.length - 1];
      if (!selectedDate || !availableDates.includes(selectedDate)) {
        setSelectedDate(latestDate);
      }
    }
  }, [availableDates, selectedDate]);

  if (!isLoaded || !isSignedIn) {
    return null;
  }

  if (loading || realtimeData.loading) {
    return (
      <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="mb-8 h-32 w-full" />
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  if (!farm) {
    return (
      <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-lg text-muted-foreground">Farm not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/20">
      <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-4">
          <Button
            variant="ghost"
            onClick={() => router.push("/farms")}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to All Farms
          </Button>
        </div>
        <FarmHeader 
          farm={farm} 
          onUploadClick={() => setCameraOpen(true)} 
          onActivityClick={() => setActivityOpen(true)}
          onHelpClick={() => setHelpOpen(true)}
        />
        
        <div className="mt-8 space-y-6">
          {/* NDVI Mode Selector and Controls */}
          <div className="flex items-center justify-between">
            <NDVIModeSelector mode={ndviMode} onModeChange={setNdviMode} />
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={realtimeData.refresh}
                disabled={realtimeData.isRefreshing}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${realtimeData.isRefreshing ? "animate-spin" : ""}`} />
                Refresh
              </Button>
              {realtimeData.lastUpdated && (
                <span className="text-xs text-muted-foreground">
                  Last: {realtimeData.lastUpdated.toLocaleTimeString()}
                </span>
              )}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              {/* Enhanced Map View with NDVI Overlay */}
              <FarmMapView
                farm={farm}
                ndviOverlayEnabled={ndviOverlayEnabled}
                ndviMode={ndviMode}
                ndviTrend={ndviTrendForDate}
                satelliteData={satelliteData}
                selectedDate={selectedDate}
                onNDVIToggle={setNdviOverlayEnabled}
                onDateChange={(date) => {
                  setSelectedDate(date);
                  const dateIndex = availableDates.indexOf(date);
                  if (dateIndex > 0) {
                    setPreviousDate(availableDates[dateIndex - 1]);
                  }
                }}
              />

              {/* Enhanced Timeline Chart */}
              <TimelineChart
                weatherData={realtimeData.weatherData}
                satelliteData={satelliteData}
                onDateClick={(date) => {
                  setSelectedDate(date);
                  // Set previous date to one before selected
                  const dateIndex = availableDates.indexOf(date);
                  if (dateIndex > 0) {
                    setPreviousDate(availableDates[dateIndex - 1]);
                  }
                }}
              />

              {/* Time-Based Monitoring */}
              <TimeBasedMonitoring
                satelliteData={satelliteData}
                ndviTrend={realtimeData.ndviTrend}
                onDateSelect={(date) => {
                  setSelectedDate(date);
                  const dateIndex = availableDates.indexOf(date);
                  if (dateIndex > 0) {
                    setPreviousDate(availableDates[dateIndex - 1]);
                  }
                }}
                selectedDate={selectedDate}
                lastUpdated={realtimeData.lastUpdated}
                nextImageExpected={realtimeData.nextRefresh ? addDays(realtimeData.nextRefresh, 3) : null}
              />

              {/* Comparison View */}
              <ComparisonView
                currentData={currentSatelliteData}
                previousData={previousSatelliteData}
                currentDate={selectedDate}
                previousDate={previousDate}
                ndviTrend={realtimeData.ndviTrend}
              />
            </div>

            <div className="space-y-6">
              {/* NDVI Statistics */}
              {realtimeData.ndviTrend && (
                <NDVIStats ndviTrend={realtimeData.ndviTrend} />
              )}

              <AlertsInbox alerts={realtimeData.alerts.slice(0, 3)} farmId={farmId} />
              <ActionCard alerts={realtimeData.alerts} farmId={farmId} />
              <QuickStats farm={farm} satelliteData={satelliteData} />
              <ActivityLog farmId={farmId} />
            </div>
          </div>
        </div>
      </div>

      <CameraModal open={cameraOpen} onOpenChange={setCameraOpen} farmId={farmId} />
      <LogActivityModal open={activityOpen} onOpenChange={setActivityOpen} farmId={farmId} />
      {farm && (
        <FarmChatbot
          open={helpOpen}
          onOpenChange={setHelpOpen}
          farm={farm}
          alerts={realtimeData.alerts}
          weatherData={realtimeData.weatherData}
          satelliteData={satelliteData}
          onFarmUpdate={async (updatedFarm) => {
            // Update farm in state and store
            setFarm(updatedFarm);
            const { useStore } = await import("@/lib/store");
            useStore.getState().updateFarm(farm.id, updatedFarm);
            
            // Try to update via API if available
            try {
              await farmsAPI.updateFarm(farm.id, updatedFarm, () => getToken());
            } catch (error) {
              console.warn("API update failed, but store updated:", error);
            }
          }}
        />
      )}
    </div>
  );
}
