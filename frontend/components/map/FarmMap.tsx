"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Square, MapPin, X, Pencil, Navigation, Check } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import dynamic from "next/dynamic";

// Dynamically import Leaflet components to avoid SSR issues
const MapContainer = dynamic(
  () => import("react-leaflet").then((mod) => mod.MapContainer),
  { ssr: false }
);
const TileLayer = dynamic(
  () => import("react-leaflet").then((mod) => mod.TileLayer),
  { ssr: false }
);
const Marker = dynamic(
  () => import("react-leaflet").then((mod) => mod.Marker),
  { ssr: false }
);
const Polygon = dynamic(
  () => import("react-leaflet").then((mod) => mod.Polygon),
  { ssr: false }
);
const Rectangle = dynamic(
  () => import("react-leaflet").then((mod) => mod.Rectangle),
  { ssr: false }
);

interface FarmMapProps {
  onLocationChange: (location: { lat: number; lng: number; polygon?: [number, number][] }) => void;
}

type DrawingMode = "none" | "point" | "rectangle" | "polygon";

function DrawingControls({ 
  mode, 
  setMode, 
  onClear,
  onFinishPolygon,
  isPolygonActive,
  onManualLocation,
  polygonPointCount
}: { 
  mode: DrawingMode; 
  setMode: (m: DrawingMode) => void;
  onClear: () => void;
  onFinishPolygon: () => void;
  isPolygonActive: boolean;
  onManualLocation: (lat: number, lng: number) => void;
  polygonPointCount: number;
}) {
  const [manualEntryOpen, setManualEntryOpen] = useState(false);
  const [manualLat, setManualLat] = useState("");
  const [manualLng, setManualLng] = useState("");

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = parseFloat(manualLat);
    const lng = parseFloat(manualLng);
    if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      onManualLocation(lat, lng);
      setManualEntryOpen(false);
      setManualLat("");
      setManualLng("");
    }
  };

  return (
    <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2 rounded-lg bg-white p-2 shadow-lg border">
      <Button
        type="button"
        variant={mode === "point" ? "default" : "outline"}
        size="sm"
        onClick={() => setMode(mode === "point" ? "none" : "point")}
        title="Click on map to place marker"
        className="w-full justify-start"
      >
        <MapPin className="mr-2 h-4 w-4" />
        Point
      </Button>
      <Button
        type="button"
        variant={mode === "rectangle" ? "default" : "outline"}
        size="sm"
        onClick={() => setMode(mode === "rectangle" ? "none" : "rectangle")}
        title="Click and drag to draw rectangle"
        className="w-full justify-start"
      >
        <Square className="mr-2 h-4 w-4" />
        Rectangle
      </Button>
      <Button
        type="button"
        variant={mode === "polygon" ? "default" : "outline"}
        size="sm"
        onClick={() => setMode(mode === "polygon" ? "none" : "polygon")}
        title="Click on map to draw free-form polygon boundary"
        className="w-full justify-start"
      >
        <Pencil className="mr-2 h-4 w-4" />
        Free Form
      </Button>
      {isPolygonActive && (
        <Button
          type="button"
          variant="default"
          size="sm"
          onClick={onFinishPolygon}
          title="Finish drawing polygon (automatically connects start to end point)"
          className="w-full justify-start bg-green-600 hover:bg-green-700"
        >
          <Check className="mr-2 h-4 w-4" />
          Finish Polygon ({polygonPointCount} points)
        </Button>
      )}
      <Dialog open={manualEntryOpen} onOpenChange={setManualEntryOpen}>
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            title="Enter location manually"
            className="w-full justify-start"
          >
            <Navigation className="mr-2 h-4 w-4" />
            Manual Entry
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Enter Location Manually</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleManualSubmit} className="space-y-4">
            <div>
              <Label htmlFor="lat">Latitude (-90 to 90)</Label>
              <Input
                id="lat"
                type="number"
                step="any"
                min="-90"
                max="90"
                value={manualLat}
                onChange={(e) => setManualLat(e.target.value)}
                placeholder="e.g., 17.3850"
                required
              />
            </div>
            <div>
              <Label htmlFor="lng">Longitude (-180 to 180)</Label>
              <Input
                id="lng"
                type="number"
                step="any"
                min="-180"
                max="180"
                value={manualLng}
                onChange={(e) => setManualLng(e.target.value)}
                placeholder="e.g., 78.4867"
                required
              />
            </div>
            <Button type="submit" className="w-full">Set Location</Button>
          </form>
        </DialogContent>
      </Dialog>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onClear}
        title="Clear selection"
        className="w-full justify-start"
      >
        <X className="mr-2 h-4 w-4" />
        Clear
      </Button>
    </div>
  );
}

// MapEvents component that uses the hook properly
function MapEvents({ 
  mode, 
  isDrawing, 
  startPoint, 
  polygonPoints,
  setPosition, 
  setRectangleBounds, 
  setPolygonPoints,
  setIsDrawing, 
  setStartPoint, 
  onLocationChange
}: {
  mode: DrawingMode;
  isDrawing: boolean;
  startPoint: any;
  polygonPoints: [number, number][];
  setPosition: (pos: { lat: number; lng: number } | null) => void;
  setRectangleBounds: (bounds: any) => void;
  setPolygonPoints: (points: [number, number][] | ((prev: [number, number][]) => [number, number][])) => void;
  setIsDrawing: (drawing: boolean) => void;
  setStartPoint: (point: any) => void;
  onLocationChange: (loc: { lat: number; lng: number; polygon?: [number, number][] }) => void;
}) {
  const { useMapEvents } = require("react-leaflet");
  const L = require("leaflet");
  
  useMapEvents({
    click(e: any) {
      if (mode === "point") {
        const newPos = { lat: e.latlng.lat, lng: e.latlng.lng };
        setPosition(newPos);
        setRectangleBounds(null);
        setPolygonPoints([]);
        onLocationChange(newPos);
      } else if (mode === "rectangle" && !isDrawing) {
        setStartPoint(e.latlng);
        setIsDrawing(true);
        setPosition(null);
        setPolygonPoints([]);
      } else if (mode === "polygon") {
        const newPoint: [number, number] = [e.latlng.lat, e.latlng.lng];
        setPolygonPoints((prev) => [...prev, newPoint]);
        setPosition(null);
        setRectangleBounds(null);
      }
    },
    mousemove(e: any) {
      if (mode === "rectangle" && isDrawing && startPoint) {
        const bounds = L.latLngBounds([startPoint, e.latlng]);
        setRectangleBounds(bounds);
      }
    },
    mouseup(e: any) {
      if (mode === "rectangle" && isDrawing && startPoint) {
        const bounds = L.latLngBounds([startPoint, e.latlng]);
        setRectangleBounds(bounds);
        setIsDrawing(false);
        
        const corners: [number, number][] = [
          [bounds.getSouth(), bounds.getWest()],
          [bounds.getSouth(), bounds.getEast()],
          [bounds.getNorth(), bounds.getEast()],
          [bounds.getNorth(), bounds.getWest()],
          [bounds.getSouth(), bounds.getWest()], // Close rectangle
        ];
        onLocationChange({
          lat: bounds.getCenter().lat,
          lng: bounds.getCenter().lng,
          polygon: corners,
        });
        setStartPoint(null);
      }
    },
  });
  
  return null;
}

function MapDrawing({ 
  mode, 
  onLocationChange,
  polygonPoints,
  setPolygonPoints
}: { 
  mode: DrawingMode; 
  onLocationChange: (loc: { lat: number; lng: number; polygon?: [number, number][] }) => void;
  polygonPoints: [number, number][];
  setPolygonPoints: (points: [number, number][] | ((prev: [number, number][]) => [number, number][])) => void;
}) {
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [rectangleBounds, setRectangleBounds] = useState<any>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPoint, setStartPoint] = useState<any>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    
    // Get user's current location
    if (typeof window !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setPosition(loc);
        },
        () => {
          const defaultLoc = { lat: 17.3850, lng: 78.4867 };
          setPosition(defaultLoc);
        }
      );
    } else {
      const defaultLoc = { lat: 17.3850, lng: 78.4867 };
      setPosition(defaultLoc);
    }
  }, []);


  if (!mounted) {
    return null;
  }

  return (
    <>
      <MapEvents
        mode={mode}
        isDrawing={isDrawing}
        startPoint={startPoint}
        polygonPoints={polygonPoints}
        setPosition={setPosition}
        setRectangleBounds={setRectangleBounds}
        setPolygonPoints={setPolygonPoints}
        setIsDrawing={setIsDrawing}
        setStartPoint={setStartPoint}
        onLocationChange={onLocationChange}
      />
      {position && mode === "point" && <Marker position={position} />}
      {rectangleBounds && (
        <Rectangle
          bounds={rectangleBounds}
          pathOptions={{ color: "#22c55e", fillColor: "#22c55e", fillOpacity: 0.2, weight: 2 }}
        />
      )}
      {polygonPoints.length > 0 && (
        <>
          <Polygon
            positions={[...polygonPoints, polygonPoints[0]]} // Show closed polygon preview (connects end to start)
            pathOptions={{ color: "#22c55e", fillColor: "#22c55e", fillOpacity: 0.2, weight: 3 }}
          />
          {polygonPoints.map((point, idx) => (
            <Marker key={idx} position={point} />
          ))}
        </>
      )}
    </>
  );
}

export function FarmMap({ onLocationChange }: FarmMapProps) {
  const [mounted, setMounted] = useState(false);
  const [drawingMode, setDrawingMode] = useState<DrawingMode>("point");
  const [polygonPoints, setPolygonPoints] = useState<[number, number][]>([]);
  const [center, setCenter] = useState<[number, number]>([17.3850, 78.4867]);
  const [shouldFinishPolygon, setShouldFinishPolygon] = useState(0);

  useEffect(() => {
    setMounted(true);
    
    // Get user's current location for map center
    if (typeof window !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCenter([pos.coords.latitude, pos.coords.longitude]);
        },
        () => {
          // Use default if geolocation fails
        }
      );
    }
    
    // Fix for default marker icon
    if (typeof window !== "undefined") {
      const L = require("leaflet");
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
        iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
        shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
      });
      
      // Import CSS
      require("leaflet/dist/leaflet.css");
    }
  }, []);

  // Handle polygon finishing
  useEffect(() => {
    if (shouldFinishPolygon > 0 && polygonPoints.length >= 3) {
      // Close the polygon by connecting last point to first
      const closedPolygon: [number, number][] = [
        ...polygonPoints,
        polygonPoints[0] // Connect end to start
      ];
      
      // Calculate center point
      const centerLat = polygonPoints.reduce((sum, p) => sum + p[0], 0) / polygonPoints.length;
      const centerLng = polygonPoints.reduce((sum, p) => sum + p[1], 0) / polygonPoints.length;
      
      onLocationChange({
        lat: centerLat,
        lng: centerLng,
        polygon: closedPolygon,
      });
      
      // Reset polygon
      setPolygonPoints([]);
      setDrawingMode("point");
      setShouldFinishPolygon(0);
    }
  }, [shouldFinishPolygon, polygonPoints, onLocationChange]);

  const handleClear = () => {
    setDrawingMode("point");
    setPolygonPoints([]);
    // Reset to default location
    const defaultLoc = { lat: center[0], lng: center[1] };
    onLocationChange(defaultLoc);
  };

  const handleFinishPolygon = () => {
    if (polygonPoints.length >= 3) {
      setShouldFinishPolygon(prev => prev + 1);
    }
  };

  const handleManualLocation = (lat: number, lng: number) => {
    setCenter([lat, lng]);
    onLocationChange({ lat, lng });
  };

  if (!mounted) {
    return (
      <div className="h-full w-full bg-muted animate-pulse flex items-center justify-center">
        <p className="text-muted-foreground">Loading map...</p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={center}
        zoom={15}
        style={{ height: "100%", width: "100%" }}
        className="z-0"
        key={`${center[0]}-${center[1]}`} // Force re-render when center changes
      >
        {/* Esri World Imagery - High-quality satellite imagery (like Google Maps satellite view) */}
        <TileLayer
          attribution='&copy; <a href="https://www.esri.com/">Esri</a> &mdash; Source: Esri, Maxar, GeoEye, Earthstar Geographics, CNES/Airbus DS, USDA, USGS, AeroGRID, IGN, and the GIS User Community'
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          maxZoom={19}
        />
        <MapDrawing 
          mode={drawingMode} 
          onLocationChange={onLocationChange}
          polygonPoints={polygonPoints}
          setPolygonPoints={setPolygonPoints}
        />
      </MapContainer>
      <DrawingControls 
        mode={drawingMode} 
        setMode={setDrawingMode} 
        onClear={handleClear}
        onFinishPolygon={handleFinishPolygon}
        isPolygonActive={drawingMode === "polygon" && polygonPoints.length >= 3}
        onManualLocation={handleManualLocation}
        polygonPointCount={polygonPoints.length}
      />
    </div>
  );
}
