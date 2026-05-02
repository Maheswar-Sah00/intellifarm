"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Cloud, Droplets, MapPin, TrendingUp } from "lucide-react";
import type { WeatherForecast, NDVITrend } from "@/types";

interface DataSummaryCardProps {
  weatherData: WeatherForecast[];
  ndviTrend: NDVITrend | null;
}

export function DataSummaryCard({
  weatherData,
  ndviTrend,
}: DataSummaryCardProps) {
  const avgTemp = weatherData.reduce((sum, w) => sum + w.temperature, 0) / weatherData.length;
  const totalRainfall = weatherData.reduce((sum, w) => sum + w.rainfall, 0);
  const heatwaveDays = weatherData.filter((w) => w.heatwaveRisk).length;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Cloud className="h-4 w-4" />
            Weather Forecast
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Avg Temperature</span>
            <span className="font-semibold">{avgTemp.toFixed(1)}°C</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">7-Day Rainfall</span>
            <span className="font-semibold">{totalRainfall.toFixed(1)}mm</span>
          </div>
          {heatwaveDays > 0 && (
            <div className="flex justify-between text-orange-600">
              <span>Heatwave Days</span>
              <span className="font-semibold">{heatwaveDays}</span>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            NDVI Trend
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {ndviTrend ? (
            <>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Current NDVI</span>
                <span className="font-semibold">{ndviTrend.current.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Trend</span>
                <span
                  className={`font-semibold ${
                    ndviTrend.trend === "increasing"
                      ? "text-green-600"
                      : ndviTrend.trend === "decreasing"
                        ? "text-red-600"
                        : "text-yellow-600"
                  }`}
                >
                  {ndviTrend.trend === "increasing"
                    ? "↑ Increasing"
                    : ndviTrend.trend === "decreasing"
                      ? "↓ Decreasing"
                      : "→ Stable"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Health Score</span>
                <span className="font-semibold">{ndviTrend.healthScore}/100</span>
              </div>
            </>
          ) : (
            <div className="text-sm text-muted-foreground">
              NDVI data unavailable
            </div>
          )}
        </CardContent>
      </Card>

    </div>
  );
}
