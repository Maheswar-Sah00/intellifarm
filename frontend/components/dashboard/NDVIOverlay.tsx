"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import type { Farm, NDVITrend } from "@/types";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Grid3x3, Waves, TrendingUp, TrendingDown, Minus } from "lucide-react";

// Import useMap dynamically - must be used inside MapContainer
const getUseMap = () => {
  if (typeof window === "undefined") return null;
  try {
    const reactLeaflet = require("react-leaflet");
    return reactLeaflet.useMap;
  } catch {
    return null;
  }
};

interface NDVIOverlayProps {
  farm: Farm;
  ndviTrend?: NDVITrend | null;
  enabled: boolean;
  mode: "heatmap" | "grid";
  onModeChange: (mode: "heatmap" | "grid") => void;
  selectedDate?: string;
}

// Generate NDVI grid data from polygon
function generateNDVIGrid(
  polygon: [number, number][],
  ndviValue: number,
  gridSize: number = 20
): Array<{ lat: number; lng: number; value: number }> {
  if (polygon.length === 0) return [];

  // Calculate bounding box
  const lats = polygon.map((p) => p[0]);
  const lngs = polygon.map((p) => p[1]);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  // Add some variability to simulate real NDVI data
  const grid: Array<{ lat: number; lng: number; value: number }> = [];
  const latStep = (maxLat - minLat) / gridSize;
  const lngStep = (maxLng - minLng) / gridSize;

  for (let i = 0; i < gridSize; i++) {
    for (let j = 0; j < gridSize; j++) {
      const lat = minLat + i * latStep;
      const lng = minLng + j * lngStep;
      
      // Add random variation (±0.15) to base NDVI value
      const variation = (Math.random() - 0.5) * 0.3;
      const value = Math.max(0, Math.min(1, ndviValue + variation));
      
      grid.push({ lat, lng, value });
    }
  }

  return grid;
}

// Check if point is inside polygon (ray casting algorithm)
function isPointInPolygon(
  point: [number, number],
  polygon: [number, number][]
): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0];
    const yi = polygon[i][1];
    const xj = polygon[j][0];
    const yj = polygon[j][1];

    const intersect =
      yi > point[1] !== yj > point[1] &&
      point[0] < ((xj - xi) * (point[1] - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

// Get NDVI color based on value
function getNDVIColor(value: number): string {
  if (value >= 0.6) return "#22c55e"; // Green - Healthy
  if (value >= 0.4) return "#eab308"; // Yellow - Moderate
  return "#ef4444"; // Red - Poor
}

// Get NDVI color with opacity for heatmap
function getNDVIColorWithOpacity(value: number, opacity: number = 0.6): string {
  const color = getNDVIColor(value);
  // Convert hex to rgba
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

// Heatmap Layer Component - must be inside MapContainer
function HeatmapLayer({ farm, ndviTrend, enabled }: { farm: Farm; ndviTrend?: NDVITrend | null; enabled: boolean }) {
  const useMap = getUseMap();
  if (!useMap) return null;
  
  let map: any;
  try {
    map = useMap();
  } catch (e) {
    // Map context not available
    return null;
  }
  
  if (!map) return null;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const polygon = farm.location?.polygon || [];

  useEffect(() => {
    if (!enabled || !ndviTrend || polygon.length === 0 || !map) return;

    const canvas = document.createElement("canvas");
    canvas.style.position = "absolute";
    canvas.style.top = "0";
    canvas.style.left = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.pointerEvents = "none";
    canvas.style.zIndex = "400";
    
    const container = map.getContainer();
    if (!container) return;
    
    container.appendChild(canvas);
    canvasRef.current = canvas;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const updateCanvas = () => {
      const bounds = map.getBounds();
      const size = map.getSize();
      canvas.width = size.x;
      canvas.height = size.y;

      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Generate grid points
      const gridSize = 30;
      const grid = generateNDVIGrid(polygon, ndviTrend.current, gridSize);

      // Draw heatmap
      grid.forEach((point) => {
        if (!isPointInPolygon([point.lat, point.lng], polygon)) return;

        const pixelPoint = map.latLngToContainerPoint([point.lat, point.lng]);
        const radius = 20;
        const opacity = 0.4 + (point.value * 0.4);

        // Create gradient
        const gradient = ctx.createRadialGradient(
          pixelPoint.x,
          pixelPoint.y,
          0,
          pixelPoint.x,
          pixelPoint.y,
          radius
        );
        gradient.addColorStop(0, getNDVIColorWithOpacity(point.value, opacity));
        gradient.addColorStop(1, getNDVIColorWithOpacity(point.value, 0));

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(pixelPoint.x, pixelPoint.y, radius, 0, 2 * Math.PI);
        ctx.fill();
      });
    };

    updateCanvas();
    map.on("moveend", updateCanvas);
    map.on("zoomend", updateCanvas);
    map.on("resize", updateCanvas);

    return () => {
      map.off("moveend", updateCanvas);
      map.off("zoomend", updateCanvas);
      map.off("resize", updateCanvas);
      if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
    };
  }, [map, enabled, ndviTrend, polygon, farm]);

  return null;
}

// Grid Layer Component - must be inside MapContainer
function GridLayer({ farm, ndviTrend, enabled }: { farm: Farm; ndviTrend?: NDVITrend | null; enabled: boolean }) {
  const useMap = getUseMap();
  if (!useMap) return null;
  
  let map: any;
  try {
    map = useMap();
  } catch (e) {
    // Map context not available
    return null;
  }
  
  if (!map) return null;
  const svgRef = useRef<SVGElement | null>(null);
  const polygon = farm.location?.polygon || [];

  useEffect(() => {
    if (!enabled || !ndviTrend || polygon.length === 0 || !map) {
      // Clean up if disabled
      if (svgRef.current && svgRef.current.parentNode) {
        svgRef.current.parentNode.removeChild(svgRef.current);
        svgRef.current = null;
      }
      return;
    }

    // Remove existing SVG if any
    const container = map.getContainer();
    if (!container) return;
    
    // Check if SVG already exists
    let svg = container.querySelector('svg[data-ndvi-grid]') as SVGElement;
    
    if (!svg) {
      svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("data-ndvi-grid", "true");
      svg.style.position = "absolute";
      svg.style.top = "0";
      svg.style.left = "0";
      svg.style.width = "100%";
      svg.style.height = "100%";
      svg.style.pointerEvents = "none";
      svg.style.zIndex = "400";
      container.appendChild(svg);
      svgRef.current = svg;
    }

    const updateSVG = () => {
      if (!svg || !map) return;
      
      const size = map.getSize();
      svg.setAttribute("width", size.x.toString());
      svg.setAttribute("height", size.y.toString());

      // Clear previous content
      svg.innerHTML = "";

      // Generate grid
      const gridSize = 20; // Increased for better visibility
      const grid = generateNDVIGrid(polygon, ndviTrend.current, gridSize);

      grid.forEach((point) => {
        if (!isPointInPolygon([point.lat, point.lng], polygon)) return;

        try {
          const pixelPoint = map.latLngToContainerPoint([point.lat, point.lng]);
          const cellSize = Math.max(10, Math.min(25, size.x / gridSize));

          const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
          rect.setAttribute("x", (pixelPoint.x - cellSize / 2).toString());
          rect.setAttribute("y", (pixelPoint.y - cellSize / 2).toString());
          rect.setAttribute("width", cellSize.toString());
          rect.setAttribute("height", cellSize.toString());
          rect.setAttribute("fill", getNDVIColor(point.value));
          rect.setAttribute("opacity", "0.75");
          rect.setAttribute("stroke", "#ffffff");
          rect.setAttribute("stroke-width", "1");
          svg.appendChild(rect);
        } catch (e) {
          // Skip invalid points
          console.debug("Skipping invalid grid point:", e);
        }
      });
    };

    // Initial render
    setTimeout(updateSVG, 100);

    map.on("moveend", updateSVG);
    map.on("zoomend", updateSVG);
    map.on("resize", updateSVG);

    return () => {
      map.off("moveend", updateSVG);
      map.off("zoomend", updateSVG);
      map.off("resize", updateSVG);
      if (svg && svg.parentNode) {
        svg.parentNode.removeChild(svg);
      }
      svgRef.current = null;
    };
  }, [map, enabled, ndviTrend, polygon, farm]);

  return null;
}

// Export components that will be used inside MapContainer
export const NDVIHeatmapLayer = HeatmapLayer;
export const NDVIGridLayer = GridLayer;

// Main overlay component (used outside MapContainer to conditionally render layers)
export function NDVIOverlay({ farm, ndviTrend, enabled, mode, onModeChange, selectedDate }: NDVIOverlayProps) {
  // This component doesn't render anything itself
  // The actual layers are rendered inside MapContainer
  return null;
}

// NDVI Statistics Component
export function NDVIStats({ ndviTrend }: { ndviTrend?: NDVITrend | null }) {
  if (!ndviTrend) return null;

  const { current, average, trend, healthScore, historicalData } = ndviTrend;

  // Calculate statistics
  const values = historicalData.map((d) => d.ndvi);
  const min = values.length > 0 ? Math.min(...values) : current;
  const max = values.length > 0 ? Math.max(...values) : current;
  const mean = average;
  const stdDev =
    values.length > 0
      ? Math.sqrt(
          values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) /
            values.length
        )
      : 0;

  const TrendIcon =
    trend === "increasing"
      ? TrendingUp
      : trend === "decreasing"
      ? TrendingDown
      : Minus;

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm">NDVI Statistics</h3>
        <div className="flex items-center gap-1 text-xs">
          <TrendIcon
            className={`h-4 w-4 ${
              trend === "increasing"
                ? "text-green-500"
                : trend === "decreasing"
                ? "text-red-500"
                : "text-gray-500"
            }`}
          />
          <span className="text-muted-foreground capitalize">{trend}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-xs text-muted-foreground">Current NDVI</p>
          <p className="font-semibold text-lg">{current.toFixed(3)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Health Score</p>
          <p className="font-semibold text-lg">{healthScore}/100</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Average</p>
          <p className="font-semibold">{average.toFixed(3)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Range</p>
          <p className="font-semibold">
            {min.toFixed(2)} - {max.toFixed(2)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Std Deviation</p>
          <p className="font-semibold">{stdDev.toFixed(3)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Data Points</p>
          <p className="font-semibold">{historicalData.length}</p>
        </div>
      </div>
    </Card>
  );
}

// NDVI Mode Selector Component
export function NDVIModeSelector({
  mode,
  onModeChange,
}: {
  mode: "heatmap" | "grid";
  onModeChange: (mode: "heatmap" | "grid") => void;
}) {
  return (
    <Tabs value={mode} onValueChange={(v) => onModeChange(v as "heatmap" | "grid")}>
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="heatmap" className="flex items-center gap-2">
          <Waves className="h-4 w-4" />
          Heatmap
        </TabsTrigger>
        <TabsTrigger value="grid" className="flex items-center gap-2">
          <Grid3x3 className="h-4 w-4" />
          Grid
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
