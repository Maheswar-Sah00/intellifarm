"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { ScheduleModal } from "@/components/actions/ScheduleModal";
import type { Alert } from "@/types";
import { useTranslation } from "@/lib/hooks/use-translation";

interface ActionCardProps {
  alerts: Alert[];
  farmId: string;
}

export function ActionCard({ alerts, farmId }: ActionCardProps) {
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const criticalAlert = alerts.find((a) => a.severity === "critical" && !a.resolved);
  const { t } = useTranslation();

  if (!criticalAlert) {
    return null;
  }

  const getActionText = () => {
    if (criticalAlert.type === "water_stress") {
      return "Irrigate now";
    }
    if (criticalAlert.type === "pest" || criticalAlert.type === "disease") {
      return "Inspect north plot";
    }
    return "Take action";
  };

  return (
    <>
      <Card className="border-primary">
        <CardHeader>
          <CardTitle>{t("dashboard.recommendedAction")}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-sm">{criticalAlert.message}</p>
          <Button className="w-full" onClick={() => setScheduleOpen(true)}>
            {getActionText()}
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">
            Estimated 20 mins with drip/CC
          </p>
        </CardContent>
      </Card>
      <ScheduleModal
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        farmId={farmId}
        alertId={criticalAlert.id}
        type={criticalAlert.type}
      />
    </>
  );
}
