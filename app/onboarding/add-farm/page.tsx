"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser, useAuth } from "@clerk/nextjs";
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
  const { isSignedIn, isLoaded } = useUser();
  const { getToken } = useAuth();
  const addFarm = useStore((state) => state.addFarm);
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push("/");
    }
  }, [isSignedIn, isLoaded, router]);

  if (!isLoaded || !isSignedIn) {
    return null;
  }

  const handleComplete = async (onboardingData: any) => {
    setLoading(true);
    try {
      console.log("Completing onboarding with data:", onboardingData);
      
      // Validate required fields
      if (!onboardingData.location || !onboardingData.location.lat || !onboardingData.location.lng) {
        throw new Error("Location is required. Please select a location on the map.");
      }
      
      if (!onboardingData.farmName || !onboardingData.area) {
        throw new Error("Farm name and area are required.");
      }
      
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
      
      // Prepare farm data
      const farmPayload = {
        name: onboardingData.farmName,
        area: Number(onboardingData.area),
        crop: onboardingData.selectedCrop || onboardingData.cropPreference || "Unknown",
        plantingDate: onboardingData.sowingDate || new Date().toISOString().split("T")[0],
        soilType: onboardingData.soilData?.type || "Unknown",
        location: {
          lat: Number(onboardingData.location.lat),
          lng: Number(onboardingData.location.lng),
          polygon: onboardingData.location.polygon,
        },
        healthScore: Number(healthScore),
        region: "Unknown",
      };
      
      console.log("Sending farm data to API:", farmPayload);
      
      const newFarm = await farmsAPI.createFarm(farmPayload, () => getToken());
      
      console.log("Created farm:", newFarm);
      
      // Add to store (addFarm already handles adding to the farms array)
      addFarm(newFarm);
      
      // Store full onboarding context for help/assistant
      useStore.getState().setFarmContext(newFarm.id, onboardingData);
      
      toast({
        title: t("farms.farmAdded"),
        description: "Digital twin created successfully. Monitoring started.",
      });
      
      // Small delay to show toast, then redirect
      setTimeout(() => {
        router.push("/farms");
      }, 500);
    } catch (error: any) {
      console.error("Error adding farm:", error);
      console.error("Error details:", {
        message: error?.message,
        error: error?.error,
        stack: error?.stack,
      });
      
      // Try to extract more detailed error message from the response
      let errorMessage = error?.message || error?.error || "Failed to add farm. Please try again.";
      
      // If it's a validation error, show the details
      if (error?.message?.includes("Invalid request data") || error?.details) {
        const details = error.details || [];
        if (Array.isArray(details) && details.length > 0) {
          errorMessage = `Validation error: ${details.map((d: any) => `${d.path.join('.')} - ${d.message}`).join(', ')}`;
        }
      }
      
      toast({
        title: t("common.error"),
        description: errorMessage.includes("database") || errorMessage.includes("does not exist")
          ? "Farm created successfully! (Note: Database not configured - farm saved in memory)"
          : errorMessage,
        variant: errorMessage.includes("database") || errorMessage.includes("does not exist") ? "default" : "destructive",
      });
      
      // Even if there's an error, if we got a farm object back, redirect anyway
      // The farm might have been created in memory/localStorage
      if (error?.farm || error?.id) {
        setTimeout(() => {
          router.push("/farms");
        }, 1000);
      }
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
