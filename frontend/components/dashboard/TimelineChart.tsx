"use client";

import { useState, useCallback, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Brush,
  ReferenceLine,
} from "recharts";
import type { WeatherData, SatelliteData } from "@/types";
import { format } from "date-fns";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface TimelineChartProps {
  weatherData: WeatherData[];
  satelliteData: SatelliteData[];
  onDateClick?: (date: string) => void;
}

export function TimelineChart({ weatherData, satelliteData, onDateClick }: TimelineChartProps) {
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);

  // Combine and sort data by date
  const chartData = useMemo(() => {
    const combined: Array<{
      date: string;
      dateObj: Date;
      greenness: number;
      moisture: number;
      rainfall: number;
      ndvi: number;
      temperature: number;
    }> = [];

    // Create a map of dates to combine data
    const dateMap = new Map<string, any>();

    weatherData.forEach((w) => {
      const dateKey = w.date;
      if (!dateMap.has(dateKey)) {
        dateMap.set(dateKey, {
          date: format(new Date(w.date), "MMM dd"),
          dateObj: new Date(w.date),
          dateKey: w.date,
          temperature: w.temperature,
          rainfall: w.rainfall,
          humidity: w.humidity,
          windSpeed: w.windSpeed,
        });
      } else {
        const existing = dateMap.get(dateKey);
        dateMap.set(dateKey, { ...existing, ...w });
      }
    });

    satelliteData.forEach((s) => {
      const dateKey = s.date;
      if (!dateMap.has(dateKey)) {
        dateMap.set(dateKey, {
          date: format(new Date(s.date), "MMM dd"),
          dateObj: new Date(s.date),
          dateKey: s.date,
        });
      }
      const existing = dateMap.get(dateKey);
      dateMap.set(dateKey, {
        ...existing,
        ndvi: s.ndvi,
        greenness: s.greenness,
        moisture: s.moisture,
      });
    });

    return Array.from(dateMap.values())
      .map((item) => ({
        date: item.date,
        dateKey: item.dateKey,
        dateObj: item.dateObj,
        greenness: item.greenness || 0,
        moisture: item.moisture || 0,
        rainfall: item.rainfall || 0,
        ndvi: item.ndvi || 0,
        temperature: item.temperature || 0,
      }))
      .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime());
  }, [weatherData, satelliteData]);

  // Calculate trend
  const calculateTrend = useCallback(() => {
    if (chartData.length < 2) return "stable";
    const ndviValues = chartData.map((d) => d.ndvi).filter((v) => v > 0);
    if (ndviValues.length < 2) return "stable";
    
    const recent = ndviValues.slice(-7).reduce((sum, v) => sum + v, 0) / Math.min(7, ndviValues.length);
    const older = ndviValues.slice(0, 7).reduce((sum, v) => sum + v, 0) / Math.min(7, ndviValues.length);
    
    if (recent > older + 0.05) return "increasing";
    if (recent < older - 0.05) return "decreasing";
    return "stable";
  }, [chartData]);

  const trend = calculateTrend();
  const TrendIcon = trend === "increasing" ? TrendingUp : trend === "decreasing" ? TrendingDown : Minus;

  const handleChartClick = useCallback(
    (data: any, index: number) => {
      if (onDateClick && chartData[index]) {
        onDateClick(chartData[index].dateKey);
      }
    },
    [onDateClick, chartData]
  );

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border rounded-lg shadow-lg">
          <p className="font-semibold mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }} className="text-sm">
              {entry.name}: {typeof entry.value === "number" ? entry.value.toFixed(2) : entry.value}
            </p>
          ))}
          {data.ndvi > 0 && (
            <p className="text-sm text-green-600 mt-1">NDVI: {data.ndvi.toFixed(3)}</p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Farm Health Timeline</CardTitle>
          {trend !== "stable" && (
            <div className="flex items-center gap-2 text-sm">
              <TrendIcon
                className={`h-4 w-4 ${
                  trend === "increasing" ? "text-green-500" : "text-red-500"
                }`}
              />
              <span className="text-muted-foreground capitalize">{trend}</span>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={350}>
          <LineChart
            data={chartData}
            onClick={handleChartClick}
            style={{ cursor: onDateClick ? "pointer" : "default" }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              angle={-45}
              textAnchor="end"
              height={80}
              interval="preserveStartEnd"
            />
            <YAxis yAxisId="left" />
            <YAxis yAxisId="right" orientation="right" />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="ndvi"
              stroke="#22c55e"
              name="NDVI"
              strokeWidth={2}
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
            />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="greenness"
              stroke="#10b981"
              name="Greenness %"
              strokeWidth={1.5}
            />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="moisture"
              stroke="#3b82f6"
              name="Moisture %"
              strokeWidth={1.5}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="rainfall"
              stroke="#0ea5e9"
              name="Rainfall (mm)"
              strokeWidth={1.5}
              strokeDasharray="5 5"
            />
            <Brush dataKey="date" height={30} />
          </LineChart>
        </ResponsiveContainer>
        {onDateClick && (
          <p className="text-xs text-muted-foreground mt-2 text-center">
            Click on a data point to view that date's map
          </p>
        )}
      </CardContent>
    </Card>
  );
}

