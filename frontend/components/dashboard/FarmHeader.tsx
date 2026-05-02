"use client";

import { useState } from "react";
import { Edit, Camera, Activity, MessageCircle, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HealthScoreBadge } from "@/components/ui/HealthScoreBadge";
import { formatDate } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/use-toast";
import type { Farm } from "@/types";
import { useTranslation } from "@/lib/hooks/use-translation";
import { FarmChatbot } from "./FarmChatbot";

interface FarmHeaderProps {
  farm: Farm;
  onUploadClick: () => void;
  onActivityClick: () => void;
  onHelpClick: () => void;
}

export function FarmHeader({ farm, onUploadClick, onActivityClick, onHelpClick }: FarmHeaderProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [farmName, setFarmName] = useState(farm.name);
  const updateFarm = useStore((state) => state.updateFarm);
  const { toast } = useToast();
  const { t } = useTranslation();

  const handleSave = () => {
    if (!farmName.trim()) {
      toast({
        title: t("common.error"),
        description: "Farm name cannot be empty",
        variant: "destructive",
      });
      return;
    }
    updateFarm(farm.id, { name: farmName.trim() });
    toast({
      title: t("common.success"),
      description: "Farm name has been updated successfully.",
    });
    setIsEditing(false);
  };

  const handleCancel = () => {
    setFarmName(farm.name);
    setIsEditing(false);
  };

  return (
    <>
      <div className="mb-8 rounded-lg border bg-background p-6 shadow-sm">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex-1">
            {isEditing ? (
              <div className="flex items-center gap-2">
                <Input
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  className="max-w-xs"
                  autoFocus
                />
                <Button size="sm" onClick={handleSave}>
                  <Save className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="outline" onClick={handleCancel}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="mb-2 flex items-center gap-3">
                <h1 className="text-3xl font-bold tracking-tight text-foreground">{farm.name}</h1>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setIsEditing(true)}>
                  <Edit className="h-4 w-4" />
                  <span className="sr-only">{t("common.edit")}</span>
                </Button>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="font-medium">{farm.area} {t("farms.hectares")}</span>
              <span>•</span>
              <span>{farm.crop}</span>
              <span>•</span>
              <span>{t("farms.planted")} {formatDate(farm.plantingDate)}</span>
            </div>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-muted-foreground">{t("farms.healthScore")}</span>
              <HealthScoreBadge score={farm.healthScore} />
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={onUploadClick}
                className="h-9"
              >
                <Camera className="mr-2 h-4 w-4" />
                {t("dashboard.uploadPhoto")}
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={onActivityClick}
                className="h-9"
              >
                <Activity className="mr-2 h-4 w-4" />
                {t("dashboard.logActivity")}
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                className="h-9"
                onClick={onHelpClick}
              >
                <MessageCircle className="mr-2 h-4 w-4" />
                {t("dashboard.help")}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
