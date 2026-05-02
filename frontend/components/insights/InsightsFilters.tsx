"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface InsightsFiltersProps {
  filters: {
    region: string;
    dateRange: string;
    crop: string;
    healthBand: string;
  };
  onFiltersChange: (filters: any) => void;
}

export function InsightsFilters({ filters, onFiltersChange }: InsightsFiltersProps) {
  return (
    <div className="flex flex-wrap gap-4">
      <div className="space-y-2">
        <Label>Region</Label>
        <Select
          value={filters.region}
          onValueChange={(value) => onFiltersChange({ ...filters, region: value })}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Regions" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Regions</SelectItem>
            <SelectItem value="Hyderabad">Hyderabad</SelectItem>
            <SelectItem value="Mumbai">Mumbai</SelectItem>
            <SelectItem value="Delhi">Delhi</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Date Range</Label>
        <Select
          value={filters.dateRange}
          onValueChange={(value) => onFiltersChange({ ...filters, dateRange: value })}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Crop</Label>
        <Select
          value={filters.crop}
          onValueChange={(value) => onFiltersChange({ ...filters, crop: value })}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Crops" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Crops</SelectItem>
            <SelectItem value="Tomato">Tomato</SelectItem>
            <SelectItem value="Rice">Rice</SelectItem>
            <SelectItem value="Wheat">Wheat</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Health Band</Label>
        <Select
          value={filters.healthBand}
          onValueChange={(value) => onFiltersChange({ ...filters, healthBand: value })}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="green">Green (70+)</SelectItem>
            <SelectItem value="yellow">Yellow (40-69)</SelectItem>
            <SelectItem value="red">Red (&lt;40)</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

