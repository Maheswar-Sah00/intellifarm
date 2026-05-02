"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useUser, useAuth } from "@clerk/nextjs";
import { FarmCard } from "@/components/farms/FarmCard";
import { FarmFilters } from "@/components/farms/FarmFilters";
import { FarmSearch } from "@/components/farms/FarmSearch";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useStore } from "@/lib/store";
import { farmsAPI } from "@/lib/api/client";
import { Plus } from "lucide-react";
import type { Farm } from "@/types";
import { useTranslation } from "@/lib/hooks/use-translation";

export default function FarmsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const { isSignedIn, isLoaded } = useUser();
  const { getToken } = useAuth();
  const farms = useStore((state) => state.farms);
  const setFarms = useStore((state) => state.setFarms);
  // Initialize filtered farms with farms from store for immediate display
  const [filteredFarms, setFilteredFarms] = useState<Farm[]>(() => {
    // Remove duplicates and initialize with store farms immediately
    const uniqueFarms = farms.filter((farm, index, self) => 
      index === self.findIndex((f) => f.id === farm.id)
    );
    return uniqueFarms;
  });
  const [isLoadingFarms, setIsLoadingFarms] = useState(false);
  const [hasTriedLoading, setHasTriedLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState({
    crop: "all",
    region: "all",
    healthStatus: "all",
  });
  const { t } = useTranslation();

  useEffect(() => {
    // Redirect to landing if not logged in
    if (isLoaded && !isSignedIn) {
      router.push("/");
      return;
    }
    
    // Check if user has phone number (non-blocking - don't wait for it)
    if (isLoaded && isSignedIn) {
      (async () => {
        try {
          // Check localStorage first
          if (typeof window !== 'undefined') {
            const savedPhone = localStorage.getItem('user_phone_number');
            if (savedPhone && savedPhone.length === 10) {
              // User has phone in localStorage, continue
              return;
            }
          }
          
          const token = await getToken();
          const phoneResponse = await fetch("/api/users/phone", {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
          
          if (phoneResponse.ok) {
            const phoneData = await phoneResponse.json();
            // Also check localStorage as fallback
            if (!phoneData.hasPhone) {
              if (typeof window !== 'undefined') {
                const savedPhone = localStorage.getItem('user_phone_number');
                if (savedPhone && savedPhone.length === 10) {
                  // Found in localStorage, continue
                  return;
                }
              }
              
              if (pathname !== "/phone-setup") {
                router.push("/phone-setup");
                return;
              }
            }
          }
        } catch (error) {
          // If phone check fails, check localStorage before blocking
          if (typeof window !== 'undefined') {
            const savedPhone = localStorage.getItem('user_phone_number');
            if (!savedPhone || savedPhone.length !== 10) {
              if (pathname !== "/phone-setup") {
                router.push("/phone-setup");
              }
            }
          }
        }
      })();
    }
    
    // Load farms from API (only if we haven't tried loading yet)
    if (isLoaded && isSignedIn && !hasTriedLoading) {
      setHasTriedLoading(true);
      setIsLoadingFarms(true);
      
      // Try to load from API, but don't clear store first
      farmsAPI.getFarms(() => getToken())
        .then((farmsData) => {
          // Check store farms after API call (in case farms were added during navigation)
          const storeFarms = useStore.getState().farms;
          
          // Merge API farms with store farms, removing duplicates by ID
          if (farmsData.length > 0) {
            // Combine API farms with store farms, removing duplicates
            const farmMap = new Map<string, Farm>();
            
            // Add API farms first (they take priority)
            farmsData.forEach((farm) => {
              farmMap.set(farm.id, farm);
            });
            
            // Add store farms that aren't in API
            storeFarms.forEach((storeFarm) => {
              if (!farmMap.has(storeFarm.id)) {
                farmMap.set(storeFarm.id, storeFarm);
              }
            });
            
            // Convert map to array and set farms
            const uniqueFarms = Array.from(farmMap.values());
            setFarms(uniqueFarms);
          } else if (storeFarms.length > 0) {
            // API returned empty, but we have farms in store - use them
            // This handles the case where database doesn't exist but farms are in localStorage
            console.log('API returned no farms, but found farms in store. Using store farms.');
            // The farms are already in the store, so they'll be displayed
            // Don't redirect - we have farms in store
          } else {
            // No farms in API or store - redirect to onboarding
            setFarms([]);
            router.push("/onboarding/add-farm");
            return;
          }
        })
      .catch((error) => {
        console.error('Failed to load farms from API:', error);
        
        // Check store farms after API error (in case farms were added during navigation)
        const storeFarms = useStore.getState().farms;
        
        // If we have farms in store, use them instead of redirecting
        if (storeFarms.length > 0) {
          console.log('API failed, but found farms in store. Using store farms.');
          // The farms are already in the store, so they'll be displayed
          // Don't clear them or redirect
        } else {
          // No farms anywhere - redirect to onboarding
          setFarms([]);
          router.push("/onboarding/add-farm");
        }
      })
      .finally(() => {
        setIsLoadingFarms(false);
      });
    }
  }, [isSignedIn, isLoaded, router, setFarms, getToken, pathname]);

  useEffect(() => {
    // Remove duplicates from farms before filtering
    const uniqueFarms = farms.filter((farm, index, self) => 
      index === self.findIndex((f) => f.id === farm.id)
    );
    
    let filtered = [...uniqueFarms];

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
  
  // Also update farms when duplicates are detected to ensure no duplicates
  useEffect(() => {
    const uniqueFarms = farms.filter((farm, index, self) => 
      index === self.findIndex((f) => f.id === farm.id)
    );
    if (uniqueFarms.length !== farms.length) {
      // If there were duplicates, update the store
      setFarms(uniqueFarms);
    }
  }, [farms, setFarms]);

  if (!isLoaded || !isSignedIn) {
    return null;
  }

  // Remove duplicates from farms for display
  const uniqueFarms = farms.filter((farm, index, self) => 
    index === self.findIndex((f) => f.id === farm.id)
  );

  // Show loading state only if we have no farms AND are still loading
  const showLoading = uniqueFarms.length === 0 && isLoadingFarms;
  // Show empty state only if we've tried loading, finished loading, and still have no farms
  const showEmptyState = uniqueFarms.length === 0 && !isLoadingFarms && hasTriedLoading;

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
          <FarmFilters filters={filters} onFiltersChange={setFilters} farms={uniqueFarms} />
        </div>

        {showLoading ? (
          // Show skeleton loaders while loading
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-lg border bg-background p-6">
                <div className="mb-4 flex items-start justify-between">
                  <div className="flex-1">
                    <Skeleton className="mb-2 h-6 w-32" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                  <Skeleton className="h-6 w-16 rounded-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
                <div className="mt-4 flex gap-2">
                  <Skeleton className="h-9 w-32" />
                  <Skeleton className="h-9 w-32" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredFarms.length === 0 && showEmptyState ? (
          <div className="rounded-lg border bg-background p-12 text-center">
            <p className="text-muted-foreground mb-4">{t("farms.noFarms")}</p>
            <Button onClick={() => router.push("/onboarding/add-farm")}>
              <Plus className="mr-2 h-4 w-4" />
              {t("farms.addFirstFarm")}
            </Button>
          </div>
        ) : filteredFarms.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredFarms.map((farm) => (
              <FarmCard key={farm.id} farm={farm} />
            ))}
            {/* Show loading indicator at the bottom if refreshing while farms are visible */}
            {isLoadingFarms && (
              <div className="col-span-full flex justify-center py-4">
                <div className="text-sm text-muted-foreground">Updating farms...</div>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
