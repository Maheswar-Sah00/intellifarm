"use client";

import { useEffect } from "react";
import { useMap } from "react-leaflet";

interface DateSpecificTileLayerProps {
  tileUrl?: string;
  tileInfo?: {
    url: string;
    bounds: [[number, number], [number, number]];
    zoom: number;
  };
  enabled?: boolean;
}

/**
 * Custom Leaflet tile layer component for displaying Google Earth Engine tiles
 * based on selected date. Handles authentication and tile loading.
 */
export function DateSpecificTileLayer({ 
  tileUrl, 
  tileInfo, 
  enabled = true 
}: DateSpecificTileLayerProps) {
  const map = useMap();

  useEffect(() => {
    if (!enabled || (!tileUrl && !tileInfo?.url)) {
      return;
    }

    if (typeof window === "undefined") {
      return;
    }

    const url = tileUrl || tileInfo?.url;
    if (!url) return;

    let geeLayer: any = null;

    // Dynamically import leaflet to avoid SSR issues
    import("leaflet").then((L) => {
      // Create a custom tile layer for Google Earth Engine
      geeLayer = L.default.tileLayer(url, {
        attribution: '&copy; Google Earth Engine &mdash; Sentinel-2',
        maxZoom: 18,
        minZoom: 1,
        tileSize: 256,
        zoomOffset: 0,
        errorTileUrl: '', // Don't show broken tile image
      });

      // Add layer to map
      geeLayer.addTo(map);

      // Fit bounds if tileInfo provides bounds
      if (tileInfo?.bounds) {
        try {
          const bounds = L.default.latLngBounds(
            [tileInfo.bounds[0][0], tileInfo.bounds[0][1]],
            [tileInfo.bounds[1][0], tileInfo.bounds[1][1]]
          );
          map.fitBounds(bounds, { padding: [20, 20] });
        } catch (error) {
          console.warn('Error fitting bounds:', error);
        }
      }
    }).catch((error) => {
      console.error('Error loading leaflet:', error);
    });

    // Cleanup: remove layer when component unmounts or props change
    return () => {
      if (geeLayer) {
        map.removeLayer(geeLayer);
      }
    };
  }, [map, tileUrl, tileInfo, enabled]);

  return null; // This component doesn't render anything
}

