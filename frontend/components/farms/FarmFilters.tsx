"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Farm } from "@/types";
import { useTranslation } from "@/lib/hooks/use-translation";

interface FarmFiltersProps {
  filters: {
    crop: string;
    region: string;
    healthStatus: string;
  };
  onFiltersChange: (filters: any) => void;
  farms: Farm[];
}

export function FarmFilters({ filters, onFiltersChange, farms }: FarmFiltersProps) {
  const crops = Array.from(new Set(farms.map((f) => f.crop)));
  const regions = Array.from(new Set(farms.map((f) => f.region).filter(Boolean)));
  const { t } = useTranslation();

  return (
    <div className="flex flex-wrap gap-4">
      <Select
        value={filters.crop}
        onValueChange={(value) => onFiltersChange({ ...filters, crop: value })}
      >
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder={t("farms.crop")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t("common.all")} {t("farms.crop")}</SelectItem>
          {crops.map((crop) => (
            <SelectItem key={crop} value={crop}>
              {crop}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.region}
        onValueChange={(value) => onFiltersChange({ ...filters, region: value })}
      >
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder={t("common.all") + " Regions"} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t("common.all")} Regions</SelectItem>
          {regions.map((region) => (
            <SelectItem key={region} value={region}>
              {region}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.healthStatus}
        onValueChange={(value) => onFiltersChange({ ...filters, healthStatus: value })}
      >
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder={t("farms.healthScore")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t("common.all")} {t("farms.healthScore")}</SelectItem>
          <SelectItem value="green">Green (70+)</SelectItem>
          <SelectItem value="yellow">Yellow (40-69)</SelectItem>
          <SelectItem value="red">Red (&lt;40)</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
