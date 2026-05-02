"use client";

import { useState, useEffect } from "react";

export function usePWAUpdate() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    let registration: ServiceWorkerRegistration | null = null;

    const checkForUpdates = async () => {
      try {
        registration = await navigator.serviceWorker.getRegistration();
        
        if (!registration) {
          return;
        }

        // Check for updates every hour
        const checkInterval = setInterval(async () => {
          try {
            await registration?.update();
          } catch (error) {
            console.error("Error checking for updates:", error);
          }
        }, 60 * 60 * 1000);

        // Listen for service worker updates
        registration.addEventListener("updatefound", () => {
          const newWorker = registration!.installing;
          
          if (!newWorker) {
            return;
          }

          newWorker.addEventListener("statechange", () => {
            if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
              // New service worker is available
              setUpdateAvailable(true);
            }
          });
        });

        // Check immediately
        await registration.update();

        return () => {
          clearInterval(checkInterval);
        };
      } catch (error) {
        console.error("Error setting up update check:", error);
      }
    };

    // Wait for service worker to be ready
    if (navigator.serviceWorker.controller) {
      checkForUpdates();
    } else {
      navigator.serviceWorker.addEventListener("controllerchange", checkForUpdates);
    }

    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", checkForUpdates);
    };
  }, []);

  const updateServiceWorker = async () => {
    if (!("serviceWorker" in navigator)) {
      return;
    }

    setIsUpdating(true);

    try {
      const registration = await navigator.serviceWorker.getRegistration();
      
      if (registration?.waiting) {
        // Tell the waiting service worker to skip waiting and activate
        registration.waiting.postMessage({ type: "SKIP_WAITING" });
        
        // Reload the page after a short delay
        setTimeout(() => {
          window.location.reload();
        }, 500);
      } else {
        // Force reload to get the new service worker
        window.location.reload();
      }
    } catch (error) {
      console.error("Error updating service worker:", error);
      setIsUpdating(false);
    }
  };

  return {
    updateAvailable,
    isUpdating,
    updateServiceWorker,
  };
}

