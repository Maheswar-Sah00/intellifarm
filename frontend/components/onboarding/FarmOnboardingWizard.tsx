"use client";

import { useState, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StepIndicator } from "./StepIndicator";
import dynamic from "next/dynamic";

const FarmMap = dynamic(() => import("@/components/map/FarmMap").then((mod) => ({ default: mod.FarmMap })), {
  ssr: false,
  loading: () => (
    <div className="h-[400px] w-full rounded-lg border overflow-hidden bg-muted animate-pulse flex items-center justify-center">
      <p className="text-muted-foreground">Loading map...</p>
    </div>
  ),
});
import { LocationDataLoader } from "./LocationDataLoader";
import { FarmerQuestions } from "./FarmerQuestions";
import { AnalysisResults } from "./AnalysisResults";
import { CropRecommendations } from "./CropRecommendations";
import { DigitalTwinSetup } from "./DigitalTwinSetup";
import { analyzeFarmConditions } from "@/lib/analysis/farm-analyzer";
import { recommendCrops } from "@/lib/analysis/crop-recommender";
import type {
  OnboardingStep,
  FarmOnboardingData,
  WeatherForecast,
  NDVITrend,
  IrrigationMethod,
} from "@/types";

interface FarmOnboardingWizardProps {
  onComplete: (data: FarmOnboardingData) => void;
  onCancel: () => void;
}

export function FarmOnboardingWizard({ onComplete, onCancel }: FarmOnboardingWizardProps) {
  const [currentStep, setCurrentStep] = useState<OnboardingStep>(1);
  const [onboardingData, setOnboardingData] = useState<Partial<FarmOnboardingData>>({});
  const [dataLoaded, setDataLoaded] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [showRecommendations, setShowRecommendations] = useState(false);

  // Step 1: Location selection + Auto-fetch data
  const handleLocationChange = (location: { lat: number; lng: number; polygon?: [number, number][] }) => {
    setOnboardingData((prev) => ({ ...prev, location }));
    setDataLoaded(false); // Reset when location changes
  };

  const handleDataLoaded = useCallback((data: {
    weatherData: WeatherForecast[];
    ndviTrend: NDVITrend | null;
  }) => {
    setOnboardingData((prev) => ({
      ...prev,
      weatherData: data.weatherData,
      ndviTrend: data.ndviTrend,
    }));
    setDataLoaded(true);
  }, []);

  // Step 2: Farmer questions + Auto-analysis + Recommendations
  const handleQuestionsSubmit = async (data: {
    cropPreference?: string;
    sowingDate: string;
    irrigationMethod: IrrigationMethod;
    photoUrl?: string;
  }) => {
    // Update onboarding data first
    const updatedData = {
      ...onboardingData,
      cropPreference: data.cropPreference,
      sowingDate: data.sowingDate,
      irrigationMethod: data.irrigationMethod,
      photoUrl: data.photoUrl,
    };
    
    setOnboardingData(updatedData);

    // Automatically perform analysis (ndviTrend can be null, analysis will handle it)
    if (updatedData.weatherData) {
      const analysis = analyzeFarmConditions({
        weatherData: updatedData.weatherData,
        ndviTrend: updatedData.ndviTrend || null,
        irrigationMethod: data.irrigationMethod,
        cropPreference: data.cropPreference,
      });

      const recommendations = await recommendCrops(
        analysis,
        data.cropPreference,
        data.irrigationMethod,
        updatedData.weatherData,
        updatedData.ndviTrend || null
      );

      setOnboardingData((prev) => ({
        ...prev,
        analysis,
        recommendations,
      }));

      // Show analysis results automatically
      setShowAnalysis(true);
    }
  };

  // Step 2: Crop selection
  const handleCropSelect = (crop: string) => {
    setOnboardingData((prev) => ({ ...prev, selectedCrop: crop }));
    // Keep recommendations visible so user can see their selection
    // Don't hide recommendations - let them continue to setup
  };

  // Step 3: Create farm
  const handleCreateFarm = (data: { name: string; area: number }) => {
    const completeData: FarmOnboardingData = {
      ...onboardingData,
      farmName: data.name,
      area: data.area,
    } as FarmOnboardingData;

    onComplete(completeData);
  };

  const handleNext = () => {
    if (currentStep < 3) {
      setCurrentStep((prev) => (prev + 1) as OnboardingStep);
      // Reset sub-step states when moving to next main step
      if (currentStep === 2) {
        setShowAnalysis(false);
        setShowRecommendations(false);
      }
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as OnboardingStep);
      // Reset sub-step states when going back
      if (currentStep === 2) {
        setShowAnalysis(false);
        setShowRecommendations(false);
      }
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        // Can proceed if location is selected and data is loaded
        return !!onboardingData.location && dataLoaded;
      case 2:
        // Can proceed if crop is selected
        return !!onboardingData.selectedCrop;
      case 3:
        return false; // Handled by form submit
      default:
        return false;
    }
  };

  return (
    <div className="space-y-6">
      <StepIndicator currentStep={currentStep} />

      <Card>
        <CardHeader>
          <CardTitle>
            {currentStep === 1 && "Step 1: Select Location & Fetch Data"}
            {currentStep === 2 && "Step 2: Farm Details, Analysis & Crop Selection"}
            {currentStep === 3 && "Step 3: Complete Setup"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Step 1: Location + Data Loading */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Mark your exact land boundary using the free-form polygon tool. Once you select a location, 
                we'll automatically fetch real-time weather, soil, and satellite data for your land area.
              </p>
              
              {!onboardingData.location ? (
                <div className="h-[400px] w-full rounded-lg border overflow-hidden relative">
                  <FarmMap onLocationChange={handleLocationChange} />
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm text-green-700 font-medium">
                      ✓ Location selected: {onboardingData.location.lat.toFixed(4)},{" "}
                      {onboardingData.location.lng.toFixed(4)}
                    </p>
                    {onboardingData.location.polygon && (
                      <p className="text-xs text-green-600 mt-1">
                        ✓ Free-form boundary drawn with {onboardingData.location.polygon.length - 1} boundary points
                      </p>
                    )}
                  </div>
                  
                  {onboardingData.location && (
                    <LocationDataLoader location={onboardingData.location} onDataLoaded={handleDataLoaded} />
                  )}
                  
                  {dataLoaded && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-sm text-blue-700 font-medium">
                        ✓ All data fetched successfully! Review the data sources above, then click "Next" to continue.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Step 2: Questions + Analysis + Recommendations */}
          {currentStep === 2 && (
            <div className="space-y-6">
              {!showAnalysis && !showRecommendations && (
                <div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Tell us about your farm. We'll analyze everything and recommend the best crops for you.
                  </p>
                  <FarmerQuestions
                    onSubmit={handleQuestionsSubmit}
                    initialData={{
                      cropPreference: onboardingData.cropPreference,
                      sowingDate: onboardingData.sowingDate,
                      irrigationMethod: onboardingData.irrigationMethod,
                      soilMoisture: onboardingData.soilMoisture,
                    }}
                  />
                </div>
              )}

              {showAnalysis && onboardingData.analysis && !showRecommendations && (
                <div className="space-y-4">
                  <AnalysisResults analysis={onboardingData.analysis} />
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setShowAnalysis(false)}>
                      Back to Details
                    </Button>
                    <Button onClick={() => setShowRecommendations(true)}>
                      View Crop Recommendations
                    </Button>
                  </div>
                </div>
              )}

              {showRecommendations && onboardingData.recommendations && (
                <div className="space-y-4">
                  <CropRecommendations
                    recommendations={onboardingData.recommendations}
                    onSelectCrop={handleCropSelect}
                    selectedCrop={onboardingData.selectedCrop}
                  />
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setShowRecommendations(false)}>
                      Back to Analysis
                    </Button>
                    {onboardingData.selectedCrop && (
                      <Button onClick={handleNext}>
                        Continue to Setup
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Final Setup */}
          {currentStep === 3 && (
            <DigitalTwinSetup
              onboardingData={onboardingData as FarmOnboardingData}
              onCreateFarm={handleCreateFarm}
            />
          )}

          {/* Navigation Buttons */}
          {currentStep !== 3 && (
            <div className="mt-6 flex justify-between">
              <Button variant="outline" onClick={handleBack} disabled={currentStep === 1}>
                Back
              </Button>
              {currentStep === 1 && (
                <Button onClick={handleNext} disabled={!canProceed()}>
                  Next: Farm Details
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
