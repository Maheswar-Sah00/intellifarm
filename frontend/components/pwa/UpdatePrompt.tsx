"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePWAUpdate } from "@/lib/hooks/use-pwa-update";

export function UpdatePrompt() {
  const { updateAvailable, isUpdating, updateServiceWorker } = usePWAUpdate();

  if (!updateAvailable) {
    return null;
  }

  return (
    <div className="fixed top-16 left-0 right-0 z-50 p-4 bg-primary text-primary-foreground shadow-lg md:top-20 md:left-auto md:right-4 md:max-w-sm md:rounded-lg">
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <h3 className="font-semibold text-sm mb-1">Update Available</h3>
          <p className="text-xs opacity-90">
            A new version of IntelliFarm is available
          </p>
        </div>
        <Button
          onClick={updateServiceWorker}
          disabled={isUpdating}
          size="sm"
          variant="secondary"
          className="shrink-0"
        >
          {isUpdating ? (
            <>
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              Updating...
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4 mr-2" />
              Update
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

