"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfidenceIndicator } from "./ConfidenceIndicator";
import Image from "next/image";
import type { MLResult } from "@/types";

interface MLResultCardProps {
  result: MLResult;
  onClose: () => void;
}

export function MLResultCard({ result, onClose }: MLResultCardProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Analysis Result</CardTitle>
          <ConfidenceIndicator confidence={result.confidence} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-lg font-semibold">{result.label}</p>
          <p className="text-sm text-muted-foreground">
            {result.confidence}% confidence
          </p>
        </div>
        {result.imageUrl && (
          <div className="relative h-64 w-full rounded-lg border overflow-hidden">
            <img
              src={result.imageUrl}
              alt="Uploaded leaf"
              className="h-full w-full object-contain"
            />
            {result.boundingBoxes?.map((box, i) => (
              <div
                key={i}
                className="absolute border-2 border-red-500"
                style={{
                  left: `${box.x}px`,
                  top: `${box.y}px`,
                  width: `${box.width}px`,
                  height: `${box.height}px`,
                }}
              >
                <span className="absolute -top-6 left-0 bg-red-500 text-white text-xs px-1">
                  {box.label}
                </span>
              </div>
            ))}
          </div>
        )}
        <div>
          <h4 className="font-semibold mb-2">Suggested Actions</h4>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {result.suggestedActions.map((action, i) => (
              <li key={i}>{action}</li>
            ))}
          </ul>
        </div>
        {result.confidence < 60 && (
          <Button variant="outline" className="w-full">
            Request Expert Review
          </Button>
        )}
        <Button onClick={onClose} className="w-full">
          Close
        </Button>
      </CardContent>
    </Card>
  );
}

