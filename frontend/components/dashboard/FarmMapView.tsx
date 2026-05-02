"use client";

import { useEffect, useState, useRef } from "react";
import dynamic from "next/dynamic";
import type { Farm } from "@/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Map, Satellite, Maximize2, Minimize2, Layers, ChevronLeft, ChevronRight, Calendar } from "lucide-react";
import { NDVIHeatmapLayer, NDVIGridLayer } from "./NDVIOverlay";
import { NDVILegend } from "@/components/ui/NDVILegend";
import { DateSpecificTileLayer } from "./DateSpecificTileLayer";
import type { NDVITrend, SatelliteData } from "@/types";
import { format } from "date-fns";
import "leaflet/dist/leaflet.css";
import "leaflet-fullscreen/dist/leaflet.fullscreen.css";

// Dynamically import MapContainer to avoid SSR issues
const MapContainer = dynamic(
  () => import("react-leaflet").then((mod) => mod.MapContainer),
  { ssr: false }
);

const TileLayer = dynamic(
  () => import("react-leaflet").then((mod) => mod.TileLayer),
  { ssr: false }
);

const Polygon = dynamic(
  () => import("react-leaflet").then((mod) => mod.Polygon),
  { ssr: false }
);

const Marker = dynamic(
  () => import("react-leaflet").then((mod) => mod.Marker),
  { ssr: false }
);

const Popup = dynamic(
  () => import("react-leaflet").then((mod) => mod.Popup),
  { ssr: false }
);

const ZoomControl = dynamic(
  () => import("react-leaflet").then((mod) => mod.ZoomControl),
  { ssr: false }
);

const ScaleControl = dynamic(
  () => import("react-leaflet").then((mod) => mod.ScaleControl),
  { ssr: false }
);

interface FarmMapViewProps {
  farm: Farm;
  ndviOverlayEnabled?: boolean;
  ndviMode?: "heatmap" | "grid";
  ndviTrend?: NDVITrend | null;
  satelliteData?: SatelliteData[];
  selectedDate?: string;
  onNDVIToggle?: (enabled: boolean) => void;
  onDateChange?: (date: string) => void;
}

type MapLayer = "satellite" | "standard";

// Calculate polygon area in hectares
function calculatePolygonArea(polygon: [number, number][]): number {
  if (polygon.length < 3) return 0;
  
  let area = 0;
  const R = 6371000; // Earth radius in meters
  
  for (let i = 0; i < polygon.length; i++) {
    const j = (i + 1) % polygon.length;
    const lat1 = (polygon[i][0] * Math.PI) / 180;
    const lat2 = (polygon[j][0] * Math.PI) / 180;
    const dLng = ((polygon[j][1] - polygon[i][1]) * Math.PI) / 180;
    
    area += Math.atan2(
      Math.sin(dLng) * Math.cos(lat2),
      Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng)
    );
  }
  
  area = Math.abs(area * R * R);
  return area / 10000; // Convert to hectares
}

export function FarmMapView({ 
  farm, 
  ndviOverlayEnabled = false, 
  ndviMode = "heatmap", 
  ndviTrend, 
  satelliteData = [],
  selectedDate,
  onNDVIToggle,
  onDateChange 
}: FarmMapViewProps) {
  const [mounted, setMounted] = useState(false);
  const [mapLayer, setMapLayer] = useState<MapLayer>("satellite");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mapScale, setMapScale] = useState<string>("");
  const polygon = farm.location?.polygon || [];
  const mapInstanceRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  // Get satellite data for selected date
  const selectedDateData = selectedDate 
    ? satelliteData.find(d => d.date === selectedDate)
    : satelliteData.length > 0 
      ? satelliteData[satelliteData.length - 1]
      : null;

  // Check if date-specific imagery is available
  const hasDateSpecificImagery = selectedDateData && (selectedDateData.imageryUrl || selectedDateData.tileInfo);

  useEffect(() => {
    setMounted(true);
    // Fix Leaflet icon issue
    if (typeof window !== "undefined") {
      import("leaflet").then((L) => {
        delete (L.Icon.Default.prototype as any)._getIconUrl;
        L.Icon.Default.mergeOptions({
          iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
          iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
          shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
        });
      });
    }
  }, []);

  // Keyboard shortcuts for date navigation
  useEffect(() => {
    if (!onDateChange || !satelliteData.length) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle if not typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      const dates = Array.from(new Set(satelliteData.map(d => d.date))).sort();
      const currentIndex = selectedDate ? dates.indexOf(selectedDate) : dates.length - 1;

      if (e.key === "ArrowLeft" && currentIndex > 0) {
        e.preventDefault();
        onDateChange(dates[currentIndex - 1]);
      } else if (e.key === "ArrowRight" && currentIndex < dates.length - 1) {
        e.preventDefault();
        onDateChange(dates[currentIndex + 1]);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedDate, satelliteData, onDateChange]);

  // Fit bounds to polygon when map is ready
  useEffect(() => {
    if (mounted && polygon.length > 0 && mapInstanceRef.current) {
      const timer = setTimeout(() => {
        try {
          const L = require("leaflet");
          const map = mapInstanceRef.current;
          if (map) {
            const bounds = L.latLngBounds(polygon);
            map.fitBounds(bounds, { padding: [20, 20] });
          }
        } catch (error) {
          console.error("Error fitting bounds:", error);
        }
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [mounted, polygon]);

  // Update map scale on zoom change
  useEffect(() => {
    if (!mounted || !mapInstanceRef.current) return;

    const updateScale = () => {
      try {
        const L = require("leaflet");
        const map = mapInstanceRef.current;
        if (map) {
          const center = map.getCenter();
          const zoom = map.getZoom();
          const point1 = map.latLngToContainerPoint(center);
          const point2 = map.latLngToContainerPoint(
            L.latLng(center.lat, center.lng + 0.1)
          );
          const metersPerPixel = (0.1 * 111320 * Math.cos(center.lat * Math.PI / 180)) / Math.abs(point2.x - point1.x);
          const scale = metersPerPixel * 100; // 100 pixels
          
          if (scale >= 1000) {
            setMapScale(`${(scale / 1000).toFixed(1)} km`);
          } else {
            setMapScale(`${Math.round(scale)} m`);
          }
        }
      } catch (error) {
        console.error("Error updating scale:", error);
      }
    };

    const map = mapInstanceRef.current;
    if (map) {
      map.on("zoomend", updateScale);
      map.on("moveend", updateScale);
      updateScale();
    }

    return () => {
      if (map) {
        map.off("zoomend", updateScale);
        map.off("moveend", updateScale);
      }
    };
  }, [mounted]);

  // Handle fullscreen
  const toggleFullscreen = () => {
    if (!mapContainerRef.current) return;

    if (!isFullscreen) {
      if (mapContainerRef.current.requestFullscreen) {
        mapContainerRef.current.requestFullscreen();
      } else if ((mapContainerRef.current as any).webkitRequestFullscreen) {
        (mapContainerRef.current as any).webkitRequestFullscreen();
      } else if ((mapContainerRef.current as any).msRequestFullscreen) {
        (mapContainerRef.current as any).msRequestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if ((document as any).webkitExitFullscreen) {
        (document as any).webkitExitFullscreen();
      } else if ((document as any).msExitFullscreen) {
        (document as any).msExitFullscreen();
      }
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).msFullscreenElement
      ));
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("msfullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
      document.removeEventListener("msfullscreenchange", handleFullscreenChange);
    };
  }, []);

  if (!mounted) {
    return (
      <Card className="h-[500px] w-full overflow-hidden">
        <div className="h-full w-full bg-muted animate-pulse flex items-center justify-center">
          <p className="text-muted-foreground">Loading map...</p>
        </div>
      </Card>
    );
  }

  const centerLat = farm.location?.lat || 17.3850;
  const centerLng = farm.location?.lng || 78.4867;

  // Calculate center from polygon if available, otherwise use farm location
  let mapCenter: [number, number] = [centerLat, centerLng];
  let initialZoom = 13;
  
  if (polygon.length > 0) {
    // Calculate center of polygon
    const sumLat = polygon.reduce((sum, point) => sum + point[0], 0);
    const sumLng = polygon.reduce((sum, point) => sum + point[1], 0);
    mapCenter = [sumLat / polygon.length, sumLng / polygon.length];
    initialZoom = 15;
  }

  const polygonArea = polygon.length > 0 ? calculatePolygonArea(polygon) : null;

  return (
    <Card className="h-[500px] w-full overflow-hidden relative" ref={mapContainerRef}>
      <style jsx global>{`
        .leaflet-container {
          height: 100% !important;
          width: 100% !important;
          z-index: 0;
        }
        .leaflet-control-zoom {
          border: none !important;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1) !important;
        }
        .leaflet-control-scale {
          border: 2px solid rgba(0,0,0,0.2) !important;
          border-top: none !important;
        }
      `}</style>
      
      {/* Map Controls Panel */}
      <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2">
        <div className="flex flex-col gap-2 bg-white/95 backdrop-blur-sm rounded-lg p-2 shadow-lg border">
          {/* Layer Toggle */}
          <Button
            variant="outline"
            size="icon"
            onClick={() => setMapLayer(mapLayer === "satellite" ? "standard" : "satellite")}
            title={mapLayer === "satellite" ? "Switch to Standard Map" : "Switch to Satellite View"}
            className="h-9 w-9"
          >
            {mapLayer === "satellite" ? <Satellite className="h-4 w-4" /> : <Map className="h-4 w-4" />}
          </Button>
          
          {/* NDVI Overlay Toggle */}
          {onNDVIToggle && (
            <Button
              variant={ndviOverlayEnabled ? "default" : "outline"}
              size="icon"
              onClick={() => onNDVIToggle(!ndviOverlayEnabled)}
              title={ndviOverlayEnabled ? "Hide NDVI Overlay" : "Show NDVI Overlay"}
              className="h-9 w-9"
            >
              <Layers className="h-4 w-4" />
            </Button>
          )}
          
          {/* Fullscreen Toggle */}
          <Button
            variant="outline"
            size="icon"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
            className="h-9 w-9"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Scale Indicator - moved to top left to avoid conflict */}
      {mapScale && (
        <div className="absolute top-4 left-4 z-[1001] bg-white/95 backdrop-blur-sm rounded px-2 py-1 text-xs font-mono shadow-lg border">
          Scale: {mapScale}
        </div>
      )}

      {/* NDVI Legend */}
      {ndviOverlayEnabled && (
        <div className="absolute bottom-20 right-4 z-[1001]">
          <NDVILegend />
        </div>
      )}

      {/* Date Navigation Controls - Bottom center */}
      {satelliteData.length > 0 && onDateChange && (() => {
        const dates = Array.from(new Set(satelliteData.map(d => d.date))).sort(
          (a, b) => new Date(a).getTime() - new Date(b).getTime()
        );
        const currentDate = selectedDate || (dates.length > 0 ? dates[dates.length - 1] : null);
        const currentIndex = currentDate ? dates.indexOf(currentDate) : -1;
        const canGoPrev = currentIndex > 0;
        const canGoNext = currentIndex >= 0 && currentIndex < dates.length - 1;
        
        return (
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-[1001] bg-white/95 backdrop-blur-sm rounded-lg shadow-lg border p-2">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (canGoPrev && currentIndex > 0) {
                      onDateChange(dates[currentIndex - 1]);
                    }
                  }}
                  disabled={!canGoPrev}
                  className="h-8"
                  title="Previous date (←)"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                
                <div className="flex items-center gap-2 px-3 min-w-[220px] justify-center">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">
                    {currentDate 
                      ? format(new Date(currentDate), "MMM dd, yyyy")
                      : "No data"}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    ({currentIndex >= 0 ? `${currentIndex + 1} / ${dates.length}` : `0 / ${dates.length}`})
                  </span>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (canGoNext && currentIndex >= 0 && currentIndex < dates.length - 1) {
                      onDateChange(dates[currentIndex + 1]);
                    }
                  }}
                  disabled={!canGoNext}
                  className="h-8"
                  title="Next date (→)"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
              {hasDateSpecificImagery && (
                <div className="text-xs text-center text-muted-foreground px-2">
                  Showing satellite imagery for selected date
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Polygon Area Display */}
      {polygonArea !== null && (
        <div className="absolute top-4 left-4 z-[1000] bg-white/95 backdrop-blur-sm rounded px-3 py-2 text-sm shadow-lg border">
          <p className="font-semibold">Field Area</p>
          <p className="text-xs text-muted-foreground">
            {polygonArea.toFixed(2)} hectares
            {farm.area && (
              <span className="ml-1">
                ({((polygonArea / farm.area) * 100).toFixed(1)}% of farm)
              </span>
            )}
          </p>
        </div>
      )}

      <MapContainer
        center={mapCenter}
        zoom={initialZoom}
        style={{ height: "100%", width: "100%", zIndex: 0 }}
        className="z-0"
        key={`${farm.id}-${polygon.length}-${mapLayer}`}
        whenCreated={(map) => {
          mapInstanceRef.current = map;
          // Fit bounds immediately if polygon exists
          if (polygon.length > 0) {
            setTimeout(() => {
              try {
                const L = require("leaflet");
                const bounds = L.latLngBounds(polygon);
                map.fitBounds(bounds, { padding: [20, 20] });
              } catch (error) {
                console.error("Error fitting bounds:", error);
              }
            }, 100);
          }
        }}
      >
        {/* Date-specific Satellite Layer (if available) */}
        {mapLayer === "satellite" && hasDateSpecificImagery && (
          <DateSpecificTileLayer
            tileUrl={selectedDateData?.imageryUrl}
            tileInfo={selectedDateData?.tileInfo}
            enabled={true}
          />
        )}
        
        {/* Fallback Satellite Layer (Esri) */}
        {mapLayer === "satellite" && !hasDateSpecificImagery && (
          <TileLayer
            attribution='&copy; <a href="https://www.esri.com/">Esri</a> &mdash; Source: Esri, Maxar, GeoEye, Earthstar Geographics, CNES/Airbus DS, USDA, USGS, AeroGRID, IGN, and the GIS User Community'
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            maxZoom={19}
          />
        )}
        
        {/* Standard Map Layer */}
        {mapLayer === "standard" && (
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />
        )}
        
        {/* Display the marked polygon */}
        {polygon.length > 0 && (
          <Polygon
            positions={polygon}
            pathOptions={{
              color: "#22c55e",
              fillColor: "#22c55e",
              fillOpacity: 0.3,
              weight: 3,
            }}
          >
            <Popup>
              <div className="text-center">
                <p className="font-semibold">{farm.name}</p>
                <p className="text-xs text-muted-foreground">
                  {farm.area} hectares
                </p>
                {polygonArea !== null && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Field: {polygonArea.toFixed(2)} ha
                  </p>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  {polygon.length} boundary points
                </p>
              </div>
            </Popup>
          </Polygon>
        )}
        
        {/* Marker at the center location */}
        <Marker position={[centerLat, centerLng]}>
          <Popup>
            <div className="text-center">
              <p className="font-semibold">{farm.name}</p>
              <p className="text-xs text-muted-foreground">
                {farm.area} hectares
              </p>
              {polygon.length > 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  {polygon.length} boundary points marked
                </p>
              )}
            </div>
          </Popup>
        </Marker>

        {/* NDVI Overlay Layers */}
        {ndviOverlayEnabled && ndviTrend && (
          <>
            {ndviMode === "heatmap" && (
              <NDVIHeatmapLayer farm={farm} ndviTrend={ndviTrend} enabled={ndviOverlayEnabled} />
            )}
            {ndviMode === "grid" && (
              <NDVIGridLayer farm={farm} ndviTrend={ndviTrend} enabled={ndviOverlayEnabled} />
            )}
          </>
        )}

        {/* Map Controls */}
        <ZoomControl position="bottomright" />
        <ScaleControl position="bottomleft" imperial={false} />
      </MapContainer>
    </Card>
  );
}
