"use client";

import { useState, useEffect } from "react";
import { X, Download, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePWAInstall } from "@/lib/hooks/use-pwa-install";
import { offlineStorage } from "@/lib/offline-storage";

export function InstallPrompt() {
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showPrompt, setShowPrompt] = useState(false);
  const [showIOSInstructions, setShowIOSInstructions] = useState(false);

  useEffect(() => {
    // Only show install prompt for iOS (Android has native browser prompts)
    // Check if user has dismissed the prompt before
    const checkDismissed = async () => {
      const dismissed = await offlineStorage.getItem("pwa-install-dismissed");
      if (dismissed || isInstalled || !isIOS) {
        return;
      }

      // Show prompt after a delay (3 seconds) - iOS only
      const timer = setTimeout(() => {
        if (isIOS) {
          setShowPrompt(true);
        }
      }, 3000);

      return () => clearTimeout(timer);
    };

    checkDismissed();
  }, [isIOS, isInstalled]);

  const handleInstall = () => {
    // Only show iOS instructions (Android uses native browser prompt)
    if (isIOS) {
      setShowIOSInstructions(true);
    }
  };

  const handleDismiss = async () => {
    setShowPrompt(false);
    await offlineStorage.setItem("pwa-install-dismissed", true);
  };

  if (!showPrompt || isInstalled) {
    return null;
  }

  if (showIOSInstructions) {
    return (
      <div className="fixed bottom-0 left-0 right-0 z-50 p-4 bg-background border-t shadow-lg md:bottom-4 md:left-4 md:right-auto md:max-w-sm md:rounded-lg md:border">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <h3 className="font-semibold text-lg mb-2">Install IntelliFarm</h3>
            <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
              <li>Tap the Share button <span className="inline-block">📤</span> at the bottom of your screen</li>
              <li>Scroll down and tap &quot;Add to Home Screen&quot;</li>
              <li>Tap &quot;Add&quot; to confirm</li>
            </ol>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setShowIOSInstructions(false);
              handleDismiss();
            }}
            className="shrink-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 bg-gradient-to-r from-primary/10 to-primary/5 border-t shadow-lg backdrop-blur-sm md:bottom-4 md:left-4 md:right-auto md:max-w-sm md:rounded-lg md:border">
      <div className="flex items-start gap-4">
        <div className="shrink-0 p-2 bg-primary/10 rounded-lg">
          <Smartphone className="h-6 w-6 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-base mb-1">Install IntelliFarm</h3>
          <p className="text-sm text-muted-foreground mb-3">
            Add to your home screen for quick access and a better experience
          </p>
          <div className="flex gap-2">
            <Button
              onClick={handleInstall}
              size="sm"
              className="flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              Install Now
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDismiss}
            >
              Maybe Later
            </Button>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleDismiss}
          className="shrink-0 h-8 w-8"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

