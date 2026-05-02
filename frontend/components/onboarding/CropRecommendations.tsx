"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, Sparkles, Star, TrendingUp } from "lucide-react";
import type { CropRecommendation } from "@/types";

interface CropRecommendationsProps {
  recommendations: CropRecommendation[];
  onSelectCrop: (crop: string) => void;
  selectedCrop?: string;
}

// Crop emojis for visual representation
const cropEmojis: Record<string, string> = {
  "Wheat": "🌾",
  "Rice": "🌾",
  "Paddy": "🌾",
  "Maize": "🌽",
  "Corn": "🌽",
  "Cotton": "🧵",
  "Groundnut": "🥜",
  "Tomato": "🍅",
  "Millets": "🌾",
  "Vegetables": "🥬",
};

// Get crop emoji or default
const getCropEmoji = (crop: string): string => {
  return cropEmojis[crop] || "🌱";
};

// Get visual rating (stars) based on score
const getRating = (score: number): number => {
  if (score >= 80) return 5;
  if (score >= 65) return 4;
  if (score >= 50) return 3;
  if (score >= 35) return 2;
  return 1;
};

// Get simple status text
const getStatusText = (score: number): string => {
  if (score >= 75) return "Excellent Match";
  if (score >= 50) return "Good Match";
  return "Fair Match";
};

// Get status color
const getStatusColor = (score: number): string => {
  if (score >= 75) return "text-green-600";
  if (score >= 50) return "text-yellow-600";
  return "text-orange-600";
};

// Get status bg
const getStatusBg = (score: number): string => {
  if (score >= 75) return "bg-green-50 border-green-200";
  if (score >= 50) return "bg-yellow-50 border-yellow-200";
  return "bg-orange-50 border-orange-200";
};

// Get factor status (visual)
const getFactorStatus = (value: number): { icon: string; color: string; text: string } => {
  if (value >= 75) return { icon: "✅", color: "text-green-600", text: "Excellent" };
  if (value >= 50) return { icon: "⚠️", color: "text-yellow-600", text: "Good" };
  return { icon: "❌", color: "text-red-600", text: "Needs Care" };
};

export function CropRecommendations({
  recommendations,
  onSelectCrop,
  selectedCrop,
}: CropRecommendationsProps) {
  const [customCrop, setCustomCrop] = useState("");

  const handleCustomCrop = () => {
    if (customCrop.trim()) {
      onSelectCrop(customCrop.trim());
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Sparkles className="h-6 w-6 text-primary" />
          <h3 className="text-2xl font-semibold tracking-tight">Recommended Crops</h3>
        </div>
        <p className="text-sm text-muted-foreground">
          Choose the best crop for your farm - we've analyzed everything for you
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {recommendations.map((rec, index) => {
          const isSelected = selectedCrop === rec.crop;
          const isBestMatch = index === 0;
          const rating = getRating(rec.suitabilityScore);
          const statusText = getStatusText(rec.suitabilityScore);

          const handleCardClick = (e: React.MouseEvent) => {
            const target = e.target as HTMLElement;
            if (target.closest('button') || target.closest('a') || target.closest('input')) {
              return;
            }
            e.preventDefault();
            e.stopPropagation();
            onSelectCrop(rec.crop);
          };

          return (
            <Card
              key={rec.crop}
              className={`cursor-pointer transition-all hover:shadow-lg ${
                isSelected
                  ? "border-primary border-2 shadow-lg ring-2 ring-primary/20"
                  : "border-border hover:border-primary/50"
              }`}
              onClick={handleCardClick}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1">
                    {/* Crop Image/Emoji - Large and prominent */}
                    <div className={`text-6xl ${isSelected ? "scale-110 transition-transform" : ""}`}>
                      {getCropEmoji(rec.crop)}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <CardTitle className="text-xl font-semibold">{rec.crop}</CardTitle>
                        {isSelected && (
                          <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0" />
                        )}
                      </div>
                      {isBestMatch && (
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary/10 text-primary rounded-full text-xs font-semibold mb-2">
                          <Sparkles className="h-3 w-3" />
                          Best Match
                        </div>
                      )}
                      
                      {/* Simple Status Badge */}
                      <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border ${getStatusBg(rec.suitabilityScore)} ${getStatusColor(rec.suitabilityScore)}`}>
                        {statusText}
                      </div>
                    </div>
                  </div>
                  
                  {/* Star Rating - Visual */}
                  <div className="flex flex-col items-center gap-1">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-5 w-5 ${
                            star <= rating
                              ? "fill-yellow-400 text-yellow-400"
                              : "fill-gray-200 text-gray-200"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-muted-foreground font-medium">
                      {rating}/5 stars
                    </span>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                {/* Simple Visual Factors */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-wide">
                    How well it matches your farm
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { name: "Climate", value: rec.matchDetails.climate, icon: "🌤️" },
                      { name: "Soil", value: rec.matchDetails.soil || 70, icon: "🌱" },
                      { name: "Water", value: rec.matchDetails.water, icon: "💧" },
                      { name: "Health", value: rec.matchDetails.ndvi, icon: "🛰️" },
                    ].map((factor) => {
                      const status = getFactorStatus(factor.value);
                      return (
                        <div key={factor.name} className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <span className="text-lg">{factor.icon}</span>
                              <span className="text-sm font-medium text-muted-foreground">
                                {factor.name}
                              </span>
                            </div>
                            <span className={`text-xs font-semibold ${status.color}`}>
                              {status.icon}
                            </span>
                          </div>
                          <Progress
                            value={factor.value}
                            className={`h-2 ${
                              factor.value >= 75
                                ? "[&>div]:bg-green-500"
                                : factor.value >= 50
                                  ? "[&>div]:bg-yellow-500"
                                  : "[&>div]:bg-red-500"
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Why this crop - Simple visual list */}
                <div className="pt-3 border-t">
                  <p className="text-sm font-semibold mb-2 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-primary" />
                    Why choose this crop?
                  </p>
                  <ul className="space-y-1.5">
                    {rec.reasons.slice(0, 3).map((reason, idx) => (
                      <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                        <span className="text-primary mt-0.5">✓</span>
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Simple Yield Prediction if available */}
                {rec.predictedYield && (
                  <div className="pt-3 border-t">
                    <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">📈</span>
                        <div>
                          <div className="text-xs text-green-600 font-medium">Expected Yield</div>
                          <div className="text-lg font-bold text-green-700">
                            {rec.predictedYield.toFixed(1)} tons
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Custom Crop Input */}
      <Card className="border-dashed">
        <CardContent className="pt-6">
          <div className="space-y-3">
            <div>
              <p className="text-sm font-semibold mb-1">Don't see your crop?</p>
              <p className="text-xs text-muted-foreground">
                Enter a custom crop name to add it to your farm
              </p>
            </div>
            <div className="flex gap-2">
              <Input
                type="text"
                value={customCrop}
                onChange={(e) => setCustomCrop(e.target.value)}
                placeholder="Enter crop name (e.g., Sugarcane, Soybean)"
                className="flex-1"
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    handleCustomCrop();
                  }
                }}
              />
              <Button 
                type="button" 
                onClick={handleCustomCrop} 
                disabled={!customCrop.trim()}
                className="min-w-[80px]"
              >
                Add Crop
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Selected Crop Confirmation */}
      {selectedCrop && (
        <div className="p-4 bg-primary/10 border border-primary/20 rounded-lg flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-primary">
              Selected: {selectedCrop}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Click "Continue to Setup" to proceed
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
