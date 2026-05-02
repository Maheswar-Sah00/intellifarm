"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FarmCard } from "@/components/farms/FarmCard";
import { FarmFilters } from "@/components/farms/FarmFilters";
import { FarmSearch } from "@/components/farms/FarmSearch";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { farmsAPI } from "@/lib/api/client";
import { Plus } from "lucide-react";
import type { Farm } from "@/types";
import { useTranslation } from "@/lib/hooks/use-translation";

export default function FarmsPage() {
  const router = useRouter();
  const user = useStore((state) => state.user);
  const farms = useStore((state) => state.farms);
  const setFarms = useStore((state) => state.setFarms);
  const [filteredFarms, setFilteredFarms] = useState<Farm[]>(farms);
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState({
    crop: "all",
    region: "all",
    healthStatus: "all",
  });
  const { t } = useTranslation();

  useEffect(() => {
    // Redirect to landing if not logged in
    if (!user) {
      router.push("/");
      return;
    }
    
    // Load farms from API
    farmsAPI.getFarms()
      .then(setFarms)
      .catch((error) => {
        console.error('Failed to load farms:', error);
      });
  }, [user, router, setFarms]);

  useEffect(() => {
    let filtered = [...farms];

    if (searchQuery) {
      filtered = filtered.filter((farm) =>
        farm.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (filters.crop && filters.crop !== "all") {
      filtered = filtered.filter((farm) => farm.crop === filters.crop);
    }

    if (filters.region && filters.region !== "all") {
      filtered = filtered.filter((farm) => farm.region === filters.region);
    }

    if (filters.healthStatus !== "all") {
      if (filters.healthStatus === "green") {
        filtered = filtered.filter((farm) => farm.healthScore >= 70);
      } else if (filters.healthStatus === "yellow") {
        filtered = filtered.filter(
          (farm) => farm.healthScore >= 40 && farm.healthScore < 70
        );
      } else if (filters.healthStatus === "red") {
        filtered = filtered.filter((farm) => farm.healthScore < 40);
      }
    }

    setFilteredFarms(filtered);
  }, [farms, searchQuery, filters]);

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-muted/20">
      <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{t("farms.myFarms")}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {t("farms.manageFarms")}
            </p>
          </div>
          <Button 
            onClick={() => router.push("/onboarding/add-farm")}
            className="h-10"
          >
            <Plus className="mr-2 h-4 w-4" />
            {t("farms.addFarm")}
          </Button>
        </div>

        <div className="mb-6 space-y-4">
          <FarmSearch value={searchQuery} onChange={setSearchQuery} />
          <FarmFilters filters={filters} onFiltersChange={setFilters} farms={farms} />
        </div>

        {filteredFarms.length === 0 ? (
          <div className="rounded-lg border bg-background p-12 text-center">
            <p className="text-muted-foreground mb-4">{t("farms.noFarms")}</p>
            <Button onClick={() => router.push("/onboarding/add-farm")}>
              <Plus className="mr-2 h-4 w-4" />
              {t("farms.addFirstFarm")}
            </Button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredFarms.map((farm) => (
              <FarmCard key={farm.id} farm={farm} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
