"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Farm, SatelliteData } from "@/types";
import { useTranslation } from "@/lib/hooks/use-translation";

interface QuickStatsProps {
  farm: Farm;
  satelliteData: SatelliteData[];
}

export function QuickStats({ farm, satelliteData }: QuickStatsProps) {
  const latestNDVI = satelliteData[satelliteData.length - 1]?.ndvi || 0;
  const { t } = useTranslation();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("dashboard.quickStats")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-sm text-muted-foreground">{t("farms.soilType")}</p>
          <p className="text-lg font-semibold">{farm.soilType}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Latest NDVI</p>
          <p className="text-lg font-semibold">{latestNDVI > 0 ? latestNDVI.toFixed(2) : "N/A"}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Last Photo</p>
          <p className="text-lg font-semibold">No photos yet</p>
        </div>
      </CardContent>
    </Card>
  );
}
