"use client";

import { AlertCard } from "./AlertCard";
import type { Alert } from "@/types";
import { useTranslation } from "@/lib/hooks/use-translation";

interface AlertsListProps {
  alerts: Alert[];
}

export function AlertsList({ alerts }: AlertsListProps) {
  const { t } = useTranslation();
  const groupedAlerts = alerts.reduce((acc, alert) => {
    if (!acc[alert.farmName]) {
      acc[alert.farmName] = [];
    }
    acc[alert.farmName].push(alert);
    return acc;
  }, {} as Record<string, Alert[]>);

  if (alerts.length === 0) {
    return (
      <div className="py-12 text-center">
        <p className="text-muted-foreground">{t("alerts.noAlerts")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {Object.entries(groupedAlerts).map(([farmName, farmAlerts]) => (
        <div key={farmName}>
          <h2 className="mb-4 text-xl font-semibold">{farmName}</h2>
          <div className="space-y-2">
            {farmAlerts.map((alert) => (
              <AlertCard key={alert.id} alert={alert} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
