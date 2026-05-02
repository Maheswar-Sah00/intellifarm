"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FarmMap } from "@/components/map/FarmMap";
import { AlertCircle } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "@/lib/hooks/use-translation";

interface AddFarmFormProps {
  onSubmit: (data: any) => void;
  onCancel: () => void;
}

export function AddFarmForm({ onSubmit, onCancel }: AddFarmFormProps) {
  const [name, setName] = useState("");
  const [crop, setCrop] = useState("");
  const [plantingDate, setPlantingDate] = useState("");
  const [soilType, setSoilType] = useState<"Sandy" | "Loamy" | "Clay" | "Unknown">("Unknown");
  const [area, setArea] = useState("");
  const [location, setLocation] = useState<{ lat: number; lng: number; polygon?: [number, number][] } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { t } = useTranslation();

  // Set default location on mount
  useEffect(() => {
    if (!location) {
      setLocation({ lat: 17.3850, lng: 78.4867 });
    }
  }, []);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    
    if (!name.trim()) {
      newErrors.name = t("farms.farmName") + " " + t("common.error").toLowerCase();
    }
    if (!crop) {
      newErrors.crop = t("farms.crop") + " " + t("common.error").toLowerCase();
    }
    if (!plantingDate) {
      newErrors.plantingDate = t("farms.plantingDate") + " " + t("common.error").toLowerCase();
    }
    if (!area || parseFloat(area) <= 0 || isNaN(parseFloat(area))) {
      newErrors.area = t("farms.areaHectares") + " " + t("common.error").toLowerCase();
    }
    if (!location) {
      newErrors.location = t("farms.selectLocation") + " " + t("common.error").toLowerCase();
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast({
        title: t("common.error"),
        description: "Please fill in all required fields correctly",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        crop,
        plantingDate,
        soilType,
        area: parseFloat(area),
        location,
      });
      // Reset form after successful submission
      setName("");
      setCrop("");
      setPlantingDate("");
      setArea("");
      setLocation({ lat: 17.3850, lng: 78.4867 });
      setErrors({});
    } catch (error) {
      console.error("Form submission error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <div>
          <Label htmlFor="map" className="mb-2 block">
            {t("farms.selectLocation")} *
          </Label>
          <div className="h-[400px] w-full rounded-lg border overflow-hidden relative">
            <FarmMap onLocationChange={setLocation} />
          </div>
          {errors.location && (
            <p className="mt-2 flex items-center gap-2 text-sm text-red-500">
              <AlertCircle className="h-4 w-4" />
              {errors.location}
            </p>
          )}
          {location && !errors.location && (
            <p className="mt-2 text-sm text-green-600">
              ✓ {t("farms.locationSelected")}: {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
            </p>
          )}
          <p className="mt-2 text-sm text-muted-foreground">
            {t("farms.useMapTools")}
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">{t("farms.farmName")} *</Label>
          <Input
            id="name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors({ ...errors, name: "" });
            }}
            required
            placeholder={t("farms.farmName")}
            className={errors.name ? "border-red-500" : ""}
            disabled={isSubmitting}
          />
          {errors.name && (
            <p className="text-sm text-red-500">{errors.name}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="crop">{t("farms.crop")} *</Label>
          <Select 
            value={crop} 
            onValueChange={(value) => {
              setCrop(value);
              if (errors.crop) setErrors({ ...errors, crop: "" });
            }}
            required
            disabled={isSubmitting}
          >
            <SelectTrigger id="crop" className={errors.crop ? "border-red-500" : ""}>
              <SelectValue placeholder={t("farms.crop")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Tomato">Tomato</SelectItem>
              <SelectItem value="Rice">Rice</SelectItem>
              <SelectItem value="Wheat">Wheat</SelectItem>
              <SelectItem value="Cotton">Cotton</SelectItem>
              <SelectItem value="Corn">Corn</SelectItem>
            </SelectContent>
          </Select>
          {errors.crop && (
            <p className="text-sm text-red-500">{errors.crop}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="plantingDate">{t("farms.plantingDate")} *</Label>
          <Input
            id="plantingDate"
            type="date"
            value={plantingDate}
            onChange={(e) => {
              setPlantingDate(e.target.value);
              if (errors.plantingDate) setErrors({ ...errors, plantingDate: "" });
            }}
            required
            max={new Date().toISOString().split("T")[0]}
            className={errors.plantingDate ? "border-red-500" : ""}
            disabled={isSubmitting}
          />
          {errors.plantingDate && (
            <p className="text-sm text-red-500">{errors.plantingDate}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="soilType">{t("farms.soilType")}</Label>
          <Select 
            value={soilType} 
            onValueChange={(v: any) => setSoilType(v)}
            disabled={isSubmitting}
          >
            <SelectTrigger id="soilType">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Sandy">Sandy</SelectItem>
              <SelectItem value="Loamy">Loamy</SelectItem>
              <SelectItem value="Clay">Clay</SelectItem>
              <SelectItem value="Unknown">Unknown</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="area">{t("farms.areaHectares")} *</Label>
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
            required
            placeholder="2.5"
            className={errors.area ? "border-red-500" : ""}
            disabled={isSubmitting}
          />
          {errors.area && (
            <p className="text-sm text-red-500">{errors.area}</p>
          )}
        </div>
      </div>

      <div className="flex gap-4">
        <Button type="submit" className="flex-1" disabled={isSubmitting}>
          {isSubmitting ? t("common.loading") : t("farms.saveAnalyze")}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          {t("common.cancel")}
        </Button>
      </div>
    </form>
  );
}
