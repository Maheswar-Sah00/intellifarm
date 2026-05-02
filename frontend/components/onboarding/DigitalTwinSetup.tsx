"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, Cloud, Droplets, TrendingUp, Bell } from "lucide-react";
import type { FarmOnboardingData } from "@/types";

interface DigitalTwinSetupProps {
  onboardingData: FarmOnboardingData;
  onCreateFarm: (data: { name: string; area: number }) => void;
  isLoading?: boolean;
}

export function DigitalTwinSetup({ onboardingData, onCreateFarm, isLoading }: DigitalTwinSetupProps) {
  const [farmName, setFarmName] = useState("");
  const [area, setArea] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors: Record<string, string> = {};
    if (!farmName.trim()) {
      newErrors.farmName = "Farm name is required";
    }
    if (!area || parseFloat(area) <= 0 || isNaN(parseFloat(area))) {
      newErrors.area = "Valid area is required";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onCreateFarm({
      name: farmName.trim(),
      area: parseFloat(area),
    });
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <h3 className="text-lg font-semibold">Setup Your Digital Twin</h3>
        <p className="text-sm text-muted-foreground mt-1">
          Complete the setup to start 24/7 monitoring of your farm
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="farmName">
              Farm Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="farmName"
              type="text"
              value={farmName}
              onChange={(e) => {
                setFarmName(e.target.value);
                if (errors.farmName) setErrors({ ...errors, farmName: "" });
              }}
              placeholder="e.g., North Field, Tomato Farm 1"
              className={errors.farmName ? "border-red-500" : ""}
              required
            />
            {errors.farmName && <p className="text-sm text-red-500">{errors.farmName}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="area">
              Area (hectares) <span className="text-red-500">*</span>
            </Label>
            <Input
              id="area"
              type="number"
              step="0.1"
              min="0.1"
              value={area}
              onChange={(e) => {
                setArea(e.target.value);
                if (errors.area) setErrors({ ...errors, area: "" });
              }}
              placeholder="2.5"
              className={errors.area ? "border-red-500" : ""}
              required
            />
            {errors.area && <p className="text-sm text-red-500">{errors.area}</p>}
          </div>
        </div>

        <Card className="bg-muted/50">
          <CardContent className="pt-6">
            <h4 className="font-semibold mb-4">What will be monitored:</h4>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="flex items-start gap-3">
                <Cloud className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="font-medium text-sm">Weather Updates</p>
                  <p className="text-xs text-muted-foreground">Daily temperature, rainfall, and forecasts</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Droplets className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="font-medium text-sm">Soil Moisture Tracking</p>
                  <p className="text-xs text-muted-foreground">Continuous monitoring of soil conditions</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <TrendingUp className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="font-medium text-sm">NDVI Trend Monitoring</p>
                  <p className="text-xs text-muted-foreground">Satellite-based crop health tracking</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Bell className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="font-medium text-sm">Early Warning Alerts</p>
                  <p className="text-xs text-muted-foreground">SMS/app notifications for critical issues</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
            <div>
              <p className="font-medium text-sm text-green-900">Ready to Start Monitoring</p>
              <p className="text-xs text-green-700 mt-1">
                Your digital twin will be created with all the data we've collected. You'll receive
                alerts and recommendations to optimize your crop yield.
              </p>
            </div>
          </div>
        </div>

        <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
          {isLoading ? "Creating Digital Twin..." : "Start Monitoring"}
        </Button>
      </form>
    </div>
  );
}
