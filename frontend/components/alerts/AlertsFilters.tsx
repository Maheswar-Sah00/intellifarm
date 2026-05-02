"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import type { Farm } from "@/types";
import { useTranslation } from "@/lib/hooks/use-translation";

interface AlertsFiltersProps {
  filters: {
    severity: string;
    unread: boolean;
    farm: string;
  };
  onFiltersChange: (filters: any) => void;
  farms: Farm[];
}

export function AlertsFilters({ filters, onFiltersChange, farms }: AlertsFiltersProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-wrap gap-4">
      <div className="space-y-2">
        <Label>{t("alerts.severity")}</Label>
        <Select
          value={filters.severity}
          onValueChange={(value) => onFiltersChange({ ...filters, severity: value })}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.all")}</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
            <SelectItem value="warn">Warning</SelectItem>
            <SelectItem value="info">Info</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>{t("farms.myFarms")}</Label>
        <Select
          value={filters.farm}
          onValueChange={(value) => onFiltersChange({ ...filters, farm: value })}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder={t("alerts.allFarms")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("alerts.allFarms")}</SelectItem>
            {farms.map((farm) => (
              <SelectItem key={farm.id} value={farm.id}>
                {farm.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-end">
        <Label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={filters.unread}
            onChange={(e) => onFiltersChange({ ...filters, unread: e.target.checked })}
            className="h-4 w-4"
          />
          {t("alerts.unread")}
        </Label>
      </div>
    </div>
  );
}
