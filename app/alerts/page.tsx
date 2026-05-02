"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser, useAuth } from "@clerk/nextjs";
import { AlertsList } from "@/components/alerts/AlertsList";
import { AlertsFilters } from "@/components/alerts/AlertsFilters";
import { BulkActions } from "@/components/alerts/BulkActions";
import { useStore } from "@/lib/store";
import { alertsAPI } from "@/lib/api/client";
import type { Alert } from "@/types";
import { useTranslation } from "@/lib/hooks/use-translation";

export default function AlertsPage() {
  const router = useRouter();
  const { isSignedIn, isLoaded } = useUser();
  const { getToken } = useAuth();
  const alerts = useStore((state) => state.alerts);
  const setAlerts = useStore((state) => state.setAlerts);
  const farms = useStore((state) => state.farms);
  const [filteredAlerts, setFilteredAlerts] = useState<Alert[]>(alerts);
  const [filters, setFilters] = useState({
    severity: "all",
    unread: false,
    farm: "all",
  });
  const { t } = useTranslation();

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push("/");
      return;
    }
    if (isLoaded && isSignedIn) {
      alertsAPI.getAlerts(undefined, () => getToken()).then(setAlerts).catch((error) => {
      console.error('Failed to load alerts:', error);
    });
    }
  }, [isSignedIn, isLoaded, router, setAlerts, getToken]);

  useEffect(() => {
    let filtered = [...alerts];

    if (filters.severity !== "all") {
      filtered = filtered.filter((a) => a.severity === filters.severity);
    }

    if (filters.unread) {
      filtered = filtered.filter((a) => !a.resolved);
    }

    if (filters.farm && filters.farm !== "all") {
      filtered = filtered.filter((a) => a.farmId === filters.farm);
    }

    setFilteredAlerts(filtered);
  }, [alerts, filters]);

  if (!isLoaded || !isSignedIn) {
    return null;
  }

  return (
    <div className="min-h-screen bg-muted/20">
      <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{t("alerts.title")}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t("alerts.viewManage")}</p>
        </div>

        <div className="mb-6 space-y-4">
          <AlertsFilters filters={filters} onFiltersChange={setFilters} farms={farms} />
          <BulkActions alerts={filteredAlerts} />
        </div>

        <AlertsList alerts={filteredAlerts} />
      </div>
    </div>
  );
}
