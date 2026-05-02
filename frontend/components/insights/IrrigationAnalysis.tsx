"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { irrigationAPI } from "@/lib/api/client";
import type { IrrigationData } from "@/lib/mock-data/irrigation-data";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";

export function IrrigationAnalysis() {
  const [data, setData] = useState<IrrigationData[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([irrigationAPI.getIrrigationData(), irrigationAPI.getIrrigationStats()]).then(
      ([irrigationData, irrigationStats]) => {
        setData(irrigationData);
        setStats(irrigationStats);
        setLoading(false);
      }
    ).catch((error) => {
      console.error('Failed to load irrigation data:', error);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  // Prepare chart data
  const methodComparison = stats?.byMethod.map((stat: any) => ({
    method: stat.method,
    "Water Usage (L/day)": Math.round(stat.avgWaterUsage),
    "Irrigation Efficiency (%)": Math.round(stat.avgIrrigationEfficiency),
    "Soil Moisture (%)": Math.round(stat.avgSoilMoisture),
  }));

  const droughtRiskData = stats?.byMethod.map((stat: any) => ({
    method: stat.method,
    "Drought Risk": Math.round(stat.avgDroughtRiskScore * 10) / 10,
    "Soil Degradation": Math.round(stat.avgSoilDegradation * 10) / 10,
  }));

  const timeSeriesData = data.map((d) => ({
    date: new Date(d.sowingDate).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    "Soil Moisture": d.soilMoisture,
    "Water Usage": d.waterUsagePerDay,
    "Irrigation Efficiency": d.irrigationEfficiency,
  }));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Irrigation Method Comparison</CardTitle>
          <CardDescription>
            Average metrics by irrigation method type
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={methodComparison}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="method" />
              <YAxis yAxisId="left" orientation="left" stroke="#8884d8" />
              <YAxis yAxisId="right" orientation="right" stroke="#82ca9d" />
              <Tooltip />
              <Legend />
              <Bar yAxisId="left" dataKey="Water Usage (L/day)" fill="#8884d8" />
              <Bar yAxisId="right" dataKey="Irrigation Efficiency (%)" fill="#82ca9d" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Drought Risk & Soil Degradation</CardTitle>
          <CardDescription>
            Risk assessment by irrigation method
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={droughtRiskData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="method" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="Drought Risk" fill="#ef4444" />
              <Bar dataKey="Soil Degradation" fill="#f59e0b" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Time Series Analysis</CardTitle>
          <CardDescription>
            Trends over time for soil moisture, water usage, and efficiency
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={timeSeriesData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis yAxisId="left" orientation="left" stroke="#8884d8" />
              <YAxis yAxisId="right" orientation="right" stroke="#82ca9d" />
              <Tooltip />
              <Legend />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="Soil Moisture"
                stroke="#8884d8"
                strokeWidth={2}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="Water Usage"
                stroke="#ef4444"
                strokeWidth={2}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="Irrigation Efficiency"
                stroke="#82ca9d"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Overall Avg Soil Moisture</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.overall.avgSoilMoisture.toFixed(1)}%
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Avg Water Usage</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.overall.avgWaterUsage.toFixed(0)} L/day
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Avg Efficiency</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.overall.avgIrrigationEfficiency.toFixed(1)}%
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Avg Drought Risk</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.overall.avgDroughtRiskScore.toFixed(1)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Irrigation Data Table</CardTitle>
          <CardDescription>Complete dataset view</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">Method</th>
                  <th className="text-left p-2">Sowing Date</th>
                  <th className="text-right p-2">Soil Moisture %</th>
                  <th className="text-right p-2">Water Usage (L/day)</th>
                  <th className="text-right p-2">Efficiency %</th>
                  <th className="text-right p-2">Drought Risk</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row, idx) => (
                  <tr key={idx} className="border-b hover:bg-muted/50">
                    <td className="p-2">{row.irrigationMethod}</td>
                    <td className="p-2">
                      {new Date(row.sowingDate).toLocaleDateString()}
                    </td>
                    <td className="text-right p-2">{row.soilMoisture}%</td>
                    <td className="text-right p-2">{row.waterUsagePerDay} L</td>
                    <td className="text-right p-2">{row.irrigationEfficiency}%</td>
                    <td className="text-right p-2">{row.droughtRiskScore}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

