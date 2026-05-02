"use client";

import { Card } from "@/components/ui/card";

export function NDVILegend() {
  return (
    <Card className="p-3 bg-white/95 backdrop-blur-sm border shadow-lg">
      <div className="space-y-2">
        <h4 className="text-xs font-semibold mb-2">NDVI Health Legend</h4>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-[#22c55e] border border-gray-300"></div>
            <span className="text-xs">Healthy (≥ 0.6)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-[#eab308] border border-gray-300"></div>
            <span className="text-xs">Moderate (0.4 - 0.6)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-[#ef4444] border border-gray-300"></div>
            <span className="text-xs">Poor (&lt; 0.4)</span>
          </div>
        </div>
      </div>
    </Card>
  );
}

