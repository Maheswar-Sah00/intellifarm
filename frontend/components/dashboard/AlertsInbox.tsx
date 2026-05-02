"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCard } from "@/components/alerts/AlertCard";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import type { Alert } from "@/types";
import { useTranslation } from "@/lib/hooks/use-translation";

interface AlertsInboxProps {
  alerts: Alert[];
  farmId: string;
}

export function AlertsInbox({ alerts, farmId }: AlertsInboxProps) {
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{t("dashboard.topAlerts")}</CardTitle>
          <Button variant="ghost" size="sm" onClick={() => router.push("/alerts")}>
            View All
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {alerts.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("alerts.noAlerts")}</p>
        ) : (
          alerts.map((alert) => <AlertCard key={alert.id} alert={alert} compact />)
        )}
      </CardContent>
    </Card>
  );
}
