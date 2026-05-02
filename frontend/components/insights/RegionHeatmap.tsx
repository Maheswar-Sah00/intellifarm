"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function RegionHeatmap() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Region Health Heatmap</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64 flex items-center justify-center border rounded-lg bg-muted">
          <p className="text-muted-foreground">Heatmap visualization (placeholder)</p>
        </div>
      </CardContent>
    </Card>
  );
}

