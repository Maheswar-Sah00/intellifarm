"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin } from "lucide-react";

interface LocationDeniedProps {
  onRetry?: () => void;
}

export function LocationDenied({ onRetry }: LocationDeniedProps) {
  return (
    <Card className="border-yellow-500">
      <CardContent className="p-6">
        <div className="flex items-start gap-4">
          <MapPin className="h-6 w-6 text-yellow-500" />
          <div className="flex-1">
            <h3 className="font-semibold mb-2">Location Permission Denied</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Allow location for faster mapping. You can still add your farm manually using the map.
            </p>
            {onRetry && (
              <Button variant="outline" onClick={onRetry}>
                Try Again
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

