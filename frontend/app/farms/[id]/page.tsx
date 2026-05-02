"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { FarmHeader } from "@/components/dashboard/FarmHeader";
import { FarmMapView } from "@/components/dashboard/FarmMapView";
import { TimelineChart } from "@/components/dashboard/TimelineChart";
import { AlertsInbox } from "@/components/dashboard/AlertsInbox";
import { ActionCard } from "@/components/dashboard/ActionCard";
import { QuickStats } from "@/components/dashboard/QuickStats";
import { ActivityLog } from "@/components/dashboard/ActivityLog";
import { useStore } from "@/lib/store";
import { farmsAPI, alertsAPI, weatherAPI, satelliteAPI } from "@/lib/api/client";
import { CameraModal } from "@/components/photo/CameraModal";
import { LogActivityModal } from "@/components/activity/LogActivityModal";
import type { Farm, Alert, WeatherData, SatelliteData } from "@/types";
import { Skeleton } from "@/components/ui/skeleton";

export default function FarmDashboardPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const farmId = params.id as string;
  const action = searchParams.get("action");

  const [farm, setFarm] = useState<Farm | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [weatherData, setWeatherData] = useState<WeatherData[]>([]);
  const [satelliteData, setSatelliteData] = useState<SatelliteData[]>([]);
  const [loading, setLoading] = useState(true);
  const [cameraOpen, setCameraOpen] = useState(action === "upload");
  const [activityOpen, setActivityOpen] = useState(action === "activity");

  useEffect(() => {
    if (!farmId) return;

    Promise.all([
      farmsAPI.getFarm(farmId),
      alertsAPI.getAlerts(farmId),
      weatherAPI.getWeatherData(farmId),
      satelliteAPI.getSatelliteData(farmId).catch(() => []),
    ]).then(([farmData, alertsData, weather, satellite]) => {
      setFarm(farmData);
      setAlerts(alertsData);
      setWeatherData(weather);
      setSatelliteData(satellite);
      setLoading(false);
    }).catch((error) => {
      console.error('Failed to load farm data:', error);
      setLoading(false);
    });
  }, [farmId]);

  if (loading) {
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
        <FarmHeader 
          farm={farm} 
          onUploadClick={() => setCameraOpen(true)} 
          onActivityClick={() => setActivityOpen(true)} 
        />
        
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <FarmMapView farm={farm} />
            <TimelineChart weatherData={weatherData} satelliteData={satelliteData} />
          </div>
          <div className="space-y-6">
            <AlertsInbox alerts={alerts.slice(0, 3)} farmId={farmId} />
            <ActionCard alerts={alerts} farmId={farmId} />
            <QuickStats farm={farm} satelliteData={satelliteData} />
            <ActivityLog farmId={farmId} />
          </div>
        </div>
      </div>

      <CameraModal open={cameraOpen} onOpenChange={setCameraOpen} farmId={farmId} />
      <LogActivityModal open={activityOpen} onOpenChange={setActivityOpen} farmId={farmId} />
    </div>
  );
}
