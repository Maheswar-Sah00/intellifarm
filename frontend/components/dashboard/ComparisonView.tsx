"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Split, Columns2, TrendingUp, TrendingDown, Minus } from "lucide-react";
import type { SatelliteData, NDVITrend } from "@/types";
import { format } from "date-fns";

interface ComparisonViewProps {
  currentData: SatelliteData | null;
  previousData: SatelliteData | null;
  currentDate?: string;
  previousDate?: string;
  ndviTrend?: NDVITrend | null;
}

type ComparisonMode = "side-by-side" | "split";

export function ComparisonView({
  currentData,
  previousData,
  currentDate,
  previousDate,
  ndviTrend,
}: ComparisonViewProps) {
  const [mode, setMode] = useState<ComparisonMode>("side-by-side");

  if (!currentData || !previousData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Comparison View</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Select two dates to compare NDVI data
          </p>
        </CardContent>
      </Card>
    );
  }

  // Calculate changes
  const ndviChange = currentData.ndvi - previousData.ndvi;
  const ndviChangePercent = previousData.ndvi > 0 
    ? (ndviChange / previousData.ndvi) * 100 
    : 0;
  
  const moistureChange = currentData.moisture - previousData.moisture;
  const greennessChange = currentData.greenness - previousData.greenness;

  const getTrendIcon = (value: number) => {
    if (value > 0) return <TrendingUp className="h-4 w-4 text-green-500" />;
    if (value < 0) return <TrendingDown className="h-4 w-4 text-red-500" />;
    return <Minus className="h-4 w-4 text-gray-500" />;
  };

  const getChangeColor = (value: number) => {
    if (value > 0) return "text-green-600";
    if (value < 0) return "text-red-600";
    return "text-gray-600";
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Previous vs Current Comparison</CardTitle>
          <Tabs value={mode} onValueChange={(v) => setMode(v as ComparisonMode)}>
            <TabsList>
              <TabsTrigger value="side-by-side" className="flex items-center gap-2">
                <Columns2 className="h-4 w-4" />
                Side-by-Side
              </TabsTrigger>
              <TabsTrigger value="split" className="flex items-center gap-2">
                <Split className="h-4 w-4" />
                Split View
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>
      <CardContent>
        {mode === "side-by-side" ? (
          <div className="grid grid-cols-2 gap-4">
            {/* Previous Data */}
            <div className="space-y-3">
              <div className="text-sm font-semibold text-muted-foreground">
                Previous: {previousDate ? format(new Date(previousDate), "MMM dd, yyyy") : "N/A"}
              </div>
              <div className="space-y-2">
                <div className="p-3 bg-muted rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">NDVI</span>
                    <span className="font-semibold">{previousData.ndvi.toFixed(3)}</span>
                  </div>
                </div>
                <div className="p-3 bg-muted rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Moisture</span>
                    <span className="font-semibold">{previousData.moisture}%</span>
                  </div>
                </div>
                <div className="p-3 bg-muted rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Greenness</span>
                    <span className="font-semibold">{previousData.greenness}%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Current Data */}
            <div className="space-y-3">
              <div className="text-sm font-semibold text-muted-foreground">
                Current: {currentDate ? format(new Date(currentDate), "MMM dd, yyyy") : "N/A"}
              </div>
              <div className="space-y-2">
                <div className="p-3 bg-muted rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">NDVI</span>
                    <span className="font-semibold">{currentData.ndvi.toFixed(3)}</span>
                  </div>
                </div>
                <div className="p-3 bg-muted rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Moisture</span>
                    <span className="font-semibold">{currentData.moisture}%</span>
                  </div>
                </div>
                <div className="p-3 bg-muted rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Greenness</span>
                    <span className="font-semibold">{currentData.greenness}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Split view with change indicators */}
            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 border rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">NDVI Change</span>
                  {getTrendIcon(ndviChange)}
                </div>
                <div className={`text-2xl font-bold ${getChangeColor(ndviChange)}`}>
                  {ndviChange >= 0 ? "+" : ""}
                  {ndviChange.toFixed(3)}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {ndviChangePercent >= 0 ? "+" : ""}
                  {ndviChangePercent.toFixed(1)}%
                </div>
              </div>

              <div className="p-4 border rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Moisture Change</span>
                  {getTrendIcon(moistureChange)}
                </div>
                <div className={`text-2xl font-bold ${getChangeColor(moistureChange)}`}>
                  {moistureChange >= 0 ? "+" : ""}
                  {moistureChange}%
                </div>
              </div>

              <div className="p-4 border rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Greenness Change</span>
                  {getTrendIcon(greennessChange)}
                </div>
                <div className={`text-2xl font-bold ${getChangeColor(greennessChange)}`}>
                  {greennessChange >= 0 ? "+" : ""}
                  {greennessChange}%
                </div>
              </div>
            </div>

            {/* Detailed comparison table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2">Metric</th>
                    <th className="text-right p-2">
                      {previousDate ? format(new Date(previousDate), "MMM dd") : "Previous"}
                    </th>
                    <th className="text-right p-2">
                      {currentDate ? format(new Date(currentDate), "MMM dd") : "Current"}
                    </th>
                    <th className="text-right p-2">Change</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b">
                    <td className="p-2">NDVI</td>
                    <td className="text-right p-2">{previousData.ndvi.toFixed(3)}</td>
                    <td className="text-right p-2">{currentData.ndvi.toFixed(3)}</td>
                    <td className={`text-right p-2 font-semibold ${getChangeColor(ndviChange)}`}>
                      {ndviChange >= 0 ? "+" : ""}
                      {ndviChange.toFixed(3)} ({ndviChangePercent >= 0 ? "+" : ""}
                      {ndviChangePercent.toFixed(1)}%)
                    </td>
                  </tr>
                  <tr className="border-b">
                    <td className="p-2">Moisture</td>
                    <td className="text-right p-2">{previousData.moisture}%</td>
                    <td className="text-right p-2">{currentData.moisture}%</td>
                    <td className={`text-right p-2 font-semibold ${getChangeColor(moistureChange)}`}>
                      {moistureChange >= 0 ? "+" : ""}
                      {moistureChange}%
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2">Greenness</td>
                    <td className="text-right p-2">{previousData.greenness}%</td>
                    <td className="text-right p-2">{currentData.greenness}%</td>
                    <td className={`text-right p-2 font-semibold ${getChangeColor(greennessChange)}`}>
                      {greennessChange >= 0 ? "+" : ""}
                      {greennessChange}%
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Change Detection Summary */}
        {ndviTrend && (
          <div className="mt-4 p-3 bg-muted rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Overall Trend</span>
              <div className="flex items-center gap-2">
                {getTrendIcon(ndviChange)}
                <span className={`text-sm font-semibold ${getChangeColor(ndviChange)}`}>
                  {ndviTrend.trend === "increasing"
                    ? "Improving"
                    : ndviTrend.trend === "decreasing"
                    ? "Declining"
                    : "Stable"}
                </span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Health Score: {ndviTrend.healthScore}/100
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

