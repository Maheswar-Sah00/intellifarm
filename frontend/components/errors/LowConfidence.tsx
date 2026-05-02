"use client";

import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

interface LowConfidenceProps {
  confidence: number;
  onRequestReview: () => void;
}

export function LowConfidence({ confidence, onRequestReview }: LowConfidenceProps) {
  return (
    <div className="bg-yellow-500/10 border border-yellow-500 rounded-lg p-4 space-y-3">
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-yellow-500 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <h4 className="font-semibold text-yellow-700 dark:text-yellow-400">
            Low Confidence ({confidence}%)
          </h4>
          <p className="text-sm text-yellow-600 dark:text-yellow-300">
            The AI model has low confidence in this result. Consider requesting expert review.
          </p>
        </div>
      </div>
      <Button variant="outline" onClick={onRequestReview} className="w-full">
        Request Expert Review
      </Button>
    </div>
  );
}

