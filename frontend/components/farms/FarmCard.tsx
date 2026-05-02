"use client";

import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { HealthScoreBadge } from "@/components/ui/HealthScoreBadge";
import { formatDate } from "@/lib/utils";
import type { Farm } from "@/types";
import { Camera, Activity, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/hooks/use-translation";

interface FarmCardProps {
  farm: Farm;
}

export function FarmCard({ farm }: FarmCardProps) {
  const router = useRouter();
  const { t } = useTranslation();

  const handleCardClick = (e: React.MouseEvent) => {
    // Prevent navigation if clicking on buttons or links
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a')) {
      return;
    }
    // Use replace to avoid adding to history stack unnecessarily
    e.preventDefault();
    e.stopPropagation();
    router.push(`/farms/${farm.id}`);
  };

  return (
    <Card
      className="cursor-pointer transition-all hover:shadow-lg"
      onClick={handleCardClick}
    >
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-xl font-semibold">{farm.name}</h3>
            <p className="text-sm text-muted-foreground">{farm.crop}</p>
          </div>
          <HealthScoreBadge score={farm.healthScore} />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{t("farms.area")}:</span>
            <span>{farm.area} {t("farms.ha")}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{t("farms.lastUpdated")}:</span>
            <span>{formatDate(farm.lastUpdated)}</span>
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              router.push(`/farms/${farm.id}?action=upload`);
            }}
          >
            <Camera className="mr-2 h-4 w-4" />
            {t("farms.uploadPhoto")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              router.push(`/farms/${farm.id}?action=activity`);
            }}
          >
            <Activity className="mr-2 h-4 w-4" />
            {t("farms.logActivity")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
