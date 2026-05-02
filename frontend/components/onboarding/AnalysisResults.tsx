"use client";

import { UnifiedScoreVisualization } from "./UnifiedScoreVisualization";
import type { FarmAnalysis } from "@/types";

interface AnalysisResultsProps {
  analysis: FarmAnalysis;
}

export function AnalysisResults({ analysis }: AnalysisResultsProps) {
  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <h3 className="text-lg font-semibold">Farm Analysis Complete</h3>
        <p className="text-sm text-muted-foreground mt-1">
          All your farm scores and metrics in one easy-to-understand view
        </p>
      </div>

      <UnifiedScoreVisualization analysis={analysis} />
    </div>
  );
}
