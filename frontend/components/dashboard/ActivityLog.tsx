"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";
import { useEffect, useState, useRef } from "react";
import { useTranslation } from "@/lib/hooks/use-translation";
import { activitiesAPI } from "@/lib/api/client";
import { useAuth } from "@clerk/nextjs";
import { useStore } from "@/lib/store";
import type { Activity } from "@/types";

interface ActivityLogProps {
  farmId: string;
}

export function ActivityLog({ farmId }: ActivityLogProps) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const { getToken } = useAuth();
  const { t } = useTranslation();
  const hasLoadedRef = useRef(false);
  const lastFarmIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!farmId) return;

    // Reset loading state if farmId changed
    if (lastFarmIdRef.current !== farmId) {
      hasLoadedRef.current = false;
      lastFarmIdRef.current = farmId;
      setActivities([]); // Clear activities when farmId changes
    }

    // Only load once per farmId
    if (hasLoadedRef.current) {
      return;
    }

    hasLoadedRef.current = true;

    // Get store activities once
    const storeActivities = useStore.getState().getFarmActivities(farmId);

    // Try to load from API first
    activitiesAPI.getActivities(farmId, () => getToken())
      .then((apiActivities) => {
        // Get fresh store activities at this point
        const currentStoreActivities = useStore.getState().getFarmActivities(farmId);
        // Merge API activities with store activities
        const allActivities = [...apiActivities, ...currentStoreActivities];
        // Remove duplicates by id and sort by timestamp (newest first)
        const uniqueActivities = Array.from(
          new Map(allActivities.map(a => [a.id, a])).values()
        ).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        setActivities(uniqueActivities);
      })
      .catch((error) => {
        // If API fails, use store activities
        const currentStoreActivities = useStore.getState().getFarmActivities(farmId);
        const sorted = [...currentStoreActivities].sort(
          (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        setActivities(sorted);
      });
  }, [farmId, getToken]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("dashboard.recentActivity")}</CardTitle>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <p className="text-sm text-muted-foreground">No recent activity</p>
        ) : (
          <div className="space-y-3">
            {activities.slice(0, 10).map((activity) => (
              <div key={activity.id} className="border-b pb-2 last:border-0">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <span className="font-medium capitalize">{activity.type}</span>
                    {activity.amount && activity.unit && (
                      <span className="text-sm text-muted-foreground ml-2">
                        ({activity.amount} {activity.unit})
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(activity.timestamp)}
                  </span>
                </div>
                {activity.notes && (
                  <p className="mt-1 text-sm text-muted-foreground">{activity.notes}</p>
                )}
                {activity.photoUrl && (
                  <div className="mt-2">
                    <img
                      src={activity.photoUrl}
                      alt="Activity photo"
                      className="w-full h-32 object-cover rounded-md border"
                      onError={(e) => {
                        // Hide image if it fails to load
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
