"use client";

import { WifiOff, Wifi } from "lucide-react";
import { useStore } from "@/lib/store";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";

export function OfflineBanner() {
  const isOffline = useStore((state) => state.isOffline);
  const [wasOffline, setWasOffline] = useState(false);
  const [showRetry, setShowRetry] = useState(false);

  useEffect(() => {
    if (isOffline) {
      setWasOffline(true);
      setShowRetry(true);
    } else if (wasOffline) {
      // Show online message briefly
      setTimeout(() => {
        setWasOffline(false);
        setShowRetry(false);
      }, 3000);
    }
  }, [isOffline, wasOffline]);

  const handleRetry = () => {
    window.location.reload();
  };

  if (!isOffline && !wasOffline) return null;

  return (
    <div className={`
      px-4 py-2 text-center text-sm flex items-center justify-center gap-2 transition-colors
      ${isOffline 
        ? "bg-yellow-500 text-white" 
        : "bg-green-500 text-white"
      }
    `}>
      {isOffline ? (
        <>
          <WifiOff className="h-4 w-4" />
          <span>Offline mode — using cached data</span>
          {showRetry && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRetry}
              className="ml-2 h-6 px-2 text-xs text-white hover:bg-yellow-600"
            >
              Retry
            </Button>
          )}
        </>
      ) : (
        <>
          <Wifi className="h-4 w-4" />
          <span>Back online</span>
        </>
      )}
    </div>
  );
}

