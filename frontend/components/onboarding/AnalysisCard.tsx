"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, AlertCircle, XCircle } from "lucide-react";

interface AnalysisCardProps {
  title: string;
  score: number;
  details: {
    label: string;
    value: string | boolean | number;
    status?: "good" | "warning" | "bad";
  }[];
}

export function AnalysisCard({ title, score, details }: AnalysisCardProps) {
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

  const getStatusIcon = (status?: "good" | "warning" | "bad") => {
    if (status === "good") return <CheckCircle2 className="h-4 w-4 text-green-600" />;
    if (status === "warning") return <AlertCircle className="h-4 w-4 text-yellow-600" />;
    if (status === "bad") return <XCircle className="h-4 w-4 text-red-600" />;
    return null;
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">{title}</CardTitle>
          <div className={`px-3 py-1 rounded-full ${getScoreBg(score)}`}>
            <span className={`text-sm font-bold ${getScoreColor(score)}`}>{score}/100</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {details.map((detail, index) => (
          <div key={index} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {getStatusIcon(detail.status)}
              <span className="text-sm text-muted-foreground">{detail.label}</span>
            </div>
            <span className="text-sm font-medium">
              {typeof detail.value === "boolean"
                ? detail.value
                  ? "Yes"
                  : "No"
                : typeof detail.value === "number"
                  ? detail.value.toFixed(1)
                  : detail.value}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
