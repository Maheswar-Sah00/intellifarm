"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, AlertCircle, XCircle, TrendingUp, TrendingDown, Minus } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import type { FarmAnalysis } from "@/types";

interface UnifiedScoreVisualizationProps {
  analysis: FarmAnalysis;
}

export function UnifiedScoreVisualization({ analysis }: UnifiedScoreVisualizationProps) {
  // Calculate overall health score (average of available scores)
  const overallScore = Math.round(
    (analysis.climateSuitability.score +
      analysis.waterAvailability.score +
      analysis.satelliteSignals.score) /
      3
  );

  const getScoreColor = (score: number) => {
    if (score >= 75) return "text-green-600";
    if (score >= 50) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreBg = (score: number) => {
    if (score >= 75) return "bg-green-100";
    if (score >= 50) return "bg-yellow-100";
    return "bg-red-100";
  };

  const getScoreStatus = (score: number): "good" | "warning" | "bad" => {
    if (score >= 75) return "good";
    if (score >= 50) return "warning";
    return "bad";
  };

  const getStatusIcon = (status: "good" | "warning" | "bad") => {
    if (status === "good") return <CheckCircle2 className="h-5 w-5 text-green-600" />;
    if (status === "warning") return <AlertCircle className="h-5 w-5 text-yellow-600" />;
    return <XCircle className="h-5 w-5 text-red-600" />;
  };

  // Prepare data for radar chart
  const radarData = [
    {
      subject: "Climate",
      score: analysis.climateSuitability.score,
      fullMark: 100,
    },
    {
      subject: "Water",
      score: analysis.waterAvailability.score,
      fullMark: 100,
    },
    {
      subject: "Satellite",
      score: analysis.satelliteSignals.score,
      fullMark: 100,
    },
  ];

  // Prepare data for bar chart comparison
  const barChartData = [
    {
      name: "Climate",
      score: analysis.climateSuitability.score,
      color: analysis.climateSuitability.score >= 75 ? "#22c55e" : analysis.climateSuitability.score >= 50 ? "#eab308" : "#ef4444",
    },
    {
      name: "Water",
      score: analysis.waterAvailability.score,
      color: analysis.waterAvailability.score >= 75 ? "#22c55e" : analysis.waterAvailability.score >= 50 ? "#eab308" : "#ef4444",
    },
    {
      name: "Satellite",
      score: analysis.satelliteSignals.score,
      color: analysis.satelliteSignals.score >= 75 ? "#22c55e" : analysis.satelliteSignals.score >= 50 ? "#eab308" : "#ef4444",
    },
  ];

  // Risk data for visualization
  const riskData = [
    { name: "Pest", value: analysis.risks.pestProbability, icon: "🐛" },
    { name: "Water Stress", value: analysis.risks.waterStressRisk, icon: "💧" },
    { name: "Temperature", value: analysis.risks.temperatureStress, icon: "🌡️" },
    { name: "Nutrients", value: analysis.risks.nutrientDeficiencyLikelihood, icon: "🌿" },
  ];

  // Gauge calculation for overall health
  const gaugePercentage = overallScore;
  const gaugeColor = overallScore >= 75 ? "#22c55e" : overallScore >= 50 ? "#eab308" : "#ef4444";

  return (
    <div className="space-y-6">
      {/* Overall Health Score - Professional Gauge */}
      <Card className="border border-border/50 shadow-sm bg-gradient-to-br from-background to-muted/20">
        <CardHeader className="pb-8">
          <div className="text-center mb-8">
            <CardTitle className="text-3xl font-semibold tracking-tight mb-2">
              Overall Farm Health
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Comprehensive assessment of your farm's condition
            </p>
          </div>
          
          <div className="flex flex-col items-center justify-center">
            {/* Professional Circular Gauge */}
            <div className="relative w-full max-w-md aspect-square flex items-center justify-center">
              <svg 
                className="w-full h-full" 
                viewBox="0 0 240 240" 
                preserveAspectRatio="xMidYMid meet"
              >
                <defs>
                  {/* Gradient definitions */}
                  <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={gaugeColor} stopOpacity="0.8" />
                    <stop offset="100%" stopColor={gaugeColor} stopOpacity="1" />
                  </linearGradient>
                  <filter id="shadow">
                    <feDropShadow dx="0" dy="2" stdDeviation="4" floodOpacity="0.1"/>
                  </filter>
                </defs>
                
                {/* Background track */}
                <circle
                  cx="120"
                  cy="120"
                  r="100"
                  fill="none"
                  stroke="#f3f4f6"
                  strokeWidth="16"
                  strokeLinecap="round"
                  transform="rotate(-90 120 120)"
                />
                
                {/* Colored progress arc */}
                <circle
                  cx="120"
                  cy="120"
                  r="100"
                  fill="none"
                  stroke="url(#gaugeGradient)"
                  strokeWidth="16"
                  strokeLinecap="round"
                  strokeDasharray={`${(gaugePercentage / 100) * 628.32} 628.32`}
                  transform="rotate(-90 120 120)"
                  className="transition-all duration-1500 ease-out"
                  style={{ filter: 'url(#shadow)' }}
                />
                
                {/* Center circle with score */}
                <circle
                  cx="120"
                  cy="120"
                  r="70"
                  fill="white"
                  stroke="#e5e7eb"
                  strokeWidth="2"
                  style={{ filter: 'url(#shadow)' }}
                />
                
                {/* Score text in center */}
                <text
                  x="120"
                  y="110"
                  textAnchor="middle"
                  fill={gaugeColor}
                  fontSize="48"
                  fontWeight="700"
                  fontFamily="system-ui, -apple-system, sans-serif"
                >
                  {overallScore}
                </text>
                <text
                  x="120"
                  y="135"
                  textAnchor="middle"
                  fill="#6b7280"
                  fontSize="14"
                  fontWeight="500"
                >
                  out of 100
                </text>
                
                {/* Status indicator */}
                <g transform="translate(120, 150)">
                  {getScoreStatus(overallScore) === "good" && (
                    <circle cx="0" cy="0" r="6" fill="#22c55e" />
                  )}
                  {getScoreStatus(overallScore) === "warning" && (
                    <circle cx="0" cy="0" r="6" fill="#eab308" />
                  )}
                  {getScoreStatus(overallScore) === "bad" && (
                    <circle cx="0" cy="0" r="6" fill="#ef4444" />
                  )}
                </g>
                
                {/* Scale markers - subtle */}
                {[0, 25, 50, 75, 100].map((value, index) => {
                  const angle = (value / 100) * 180 - 90;
                  const rad = (angle * Math.PI) / 180;
                  const x1 = 120 + 100 * Math.cos(rad);
                  const y1 = 120 + 100 * Math.sin(rad);
                  const x2 = 120 + 92 * Math.cos(rad);
                  const y2 = 120 + 92 * Math.sin(rad);
                  
                  return (
                    <g key={value}>
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="#d1d5db"
                        strokeWidth="2"
                      />
                      <text
                        x={120 + 80 * Math.cos(rad)}
                        y={120 + 80 * Math.sin(rad)}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="#9ca3af"
                        fontSize="11"
                        fontWeight="600"
                      >
                        {value}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
            
            {/* Status badge below gauge */}
            <div className="mt-8 text-center">
              <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${getScoreBg(overallScore)} border border-current/20`}>
                {getStatusIcon(getScoreStatus(overallScore))}
                <span className={`text-base font-semibold ${getScoreColor(overallScore)}`}>
                  {overallScore >= 75 ? "Excellent Condition" : overallScore >= 50 ? "Good Condition" : "Needs Attention"}
                </span>
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Bar Chart Comparison */}
      <Card className="border border-border/50 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-xl font-semibold tracking-tight">Detailed Score Comparison</CardTitle>
          <p className="text-sm text-muted-foreground mt-1.5">
            Individual metric breakdown for comprehensive analysis
          </p>
        </CardHeader>
        <CardContent className="pt-2">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={barChartData} layout="vertical" margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={true} vertical={false} />
              <XAxis 
                type="number" 
                domain={[0, 100]} 
                tick={{ fill: "#6b7280", fontSize: 12, fontWeight: 500 }}
                axisLine={{ stroke: "#e5e7eb" }}
                tickLine={{ stroke: "#e5e7eb" }}
              />
              <YAxis 
                dataKey="name" 
                type="category" 
                tick={{ fill: "#374151", fontSize: 13, fontWeight: 600 }}
                width={90}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "white",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                  boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                  padding: "8px 12px",
                }}
                formatter={(value: number) => [`${value}/100`, "Score"]}
                labelStyle={{ fontWeight: 600, marginBottom: "4px" }}
              />
              <Bar 
                dataKey="score" 
                radius={[0, 6, 6, 0]}
                barSize={40}
              >
                {barChartData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={entry.color}
                    style={{ 
                      filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.08))',
                      transition: 'all 0.3s ease'
                    }}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

    </div>
  );
}
