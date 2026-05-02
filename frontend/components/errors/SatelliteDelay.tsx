"use client";

import { AlertCircle } from "lucide-react";

export function SatelliteDelay() {
  return (
    <div className="bg-yellow-500/10 border border-yellow-500 rounded-lg p-4 flex items-start gap-3">
      <AlertCircle className="h-5 w-5 text-yellow-500 flex-shrink-0 mt-0.5" />
      <div>
        <h4 className="font-semibold text-yellow-700 dark:text-yellow-400">
          Satellite data delayed
        </h4>
        <p className="text-sm text-yellow-600 dark:text-yellow-300">
          Using weather + images. Full satellite data will be available shortly.
        </p>
      </div>
    </div>
  );
}

