"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { InsightsFilters } from "@/components/insights/InsightsFilters";
import { RegionHeatmap } from "@/components/insights/RegionHeatmap";
import { PerformanceTable } from "@/components/insights/PerformanceTable";
import { TrendCharts } from "@/components/insights/TrendCharts";
import { ExportButtons } from "@/components/insights/ExportButtons";
import { IrrigationAnalysis } from "@/components/insights/IrrigationAnalysis";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTranslation } from "@/lib/hooks/use-translation";

export default function InsightsPage() {
  const router = useRouter();
  const { isSignedIn, isLoaded } = useUser();
  const [filters, setFilters] = useState({
    region: "all",
    dateRange: "30",
    crop: "all",
    healthBand: "all",
  });
  const { t } = useTranslation();

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push("/");
      return;
    }
  }, [isSignedIn, isLoaded, router]);

  if (!isLoaded || !isSignedIn) {
    return null;
  }

  return (
    <div className="min-h-screen bg-muted/20">
      <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{t("insights.title")}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t("insights.description")}</p>
        </div>

        <Tabs defaultValue="irrigation" className="space-y-6">
          <TabsList>
            <TabsTrigger value="irrigation">{t("insights.irrigationAnalysis")}</TabsTrigger>
            <TabsTrigger value="overview">{t("insights.farmOverview")}</TabsTrigger>
          </TabsList>

          <TabsContent value="irrigation" className="space-y-6">
            <IrrigationAnalysis />
          </TabsContent>

          <TabsContent value="overview" className="space-y-6">
            <div className="mb-6">
              <InsightsFilters filters={filters} onFiltersChange={setFilters} />
            </div>
            <RegionHeatmap />
            <TrendCharts />
            <PerformanceTable />
            <ExportButtons />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
