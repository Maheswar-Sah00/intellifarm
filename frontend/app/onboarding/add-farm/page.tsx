"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FarmOnboardingWizard } from "@/components/onboarding/FarmOnboardingWizard";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/use-toast";
import { farmsAPI } from "@/lib/api/client";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/hooks/use-translation";

export default function AddFarmPage() {
  const router = useRouter();
  const user = useStore((state) => state.user);
  const addFarm = useStore((state) => state.addFarm);
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    if (!user) {
      router.push("/");
    }
  }, [user, router]);

  if (!user) {
    return null;
  }

  const handleComplete = async (onboardingData: any) => {
    setLoading(true);
    try {
      console.log("Completing onboarding with data:", onboardingData);
      
      // Calculate initial health score from analysis if available
      // Note: FarmAnalysis only has climateSuitability, waterAvailability, and satelliteSignals (no soilSuitability)
      const healthScore = onboardingData.analysis
        ? Math.round(
            (onboardingData.analysis.climateSuitability.score +
              onboardingData.analysis.waterAvailability.score +
              onboardingData.analysis.satelliteSignals.score) /
              3
          )
        : 75;
      
      const newFarm = await farmsAPI.createFarm({
        name: onboardingData.farmName,
        area: onboardingData.area,
        crop: onboardingData.selectedCrop || onboardingData.cropPreference || "Unknown",
        plantingDate: onboardingData.sowingDate || new Date().toISOString().split("T")[0],
        soilType: onboardingData.soilData?.type || "Unknown",
        location: {
          lat: onboardingData.location.lat,
          lng: onboardingData.location.lng,
          polygon: onboardingData.location.polygon,
        },
        healthScore,
        region: "Unknown",
      });
      
      console.log("Created farm:", newFarm);
      
      // Add to store
      addFarm(newFarm);
      
      // Also update the farms list in store
      const currentFarms = useStore.getState().farms;
      useStore.getState().setFarms([...currentFarms, newFarm]);
      
      toast({
        title: t("farms.farmAdded"),
        description: "Digital twin created successfully. Monitoring started.",
      });
      
      // Small delay to show toast, then redirect
      setTimeout(() => {
        router.push("/farms");
      }, 500);
    } catch (error) {
      console.error("Error adding farm:", error);
      toast({
        title: t("common.error"),
        description: "Failed to add farm. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/20">
      <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <Button
          variant="ghost"
          onClick={() => router.push("/farms")}
          className="mb-4"
          disabled={loading}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t("common.back")}
        </Button>
        <div className="mx-auto max-w-4xl">
          <FarmOnboardingWizard
            onComplete={handleComplete}
            onCancel={() => router.push("/farms")}
          />
        </div>
      </div>
    </div>
  );
}
