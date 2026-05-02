/**
 * Custom hook for polling alert generation every 5 minutes
 * This is useful for demonstration purposes to automatically generate alerts
 */

import { useEffect, useRef } from 'react';
import { useAuth } from '@clerk/nextjs';
import { alertsAPI } from '@/lib/api/client';
import { useStore } from '@/lib/store';

const POLLING_INTERVAL = 5 * 60 * 1000; // 5 minutes in milliseconds

export function useAlertPolling(enabled: boolean = true) {
  const { getToken, isLoaded } = useAuth();
  const setAlerts = useStore((state) => state.setAlerts);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isGeneratingRef = useRef(false);

  useEffect(() => {
    if (!enabled || !isLoaded) {
      return;
    }

    const generateAlerts = async () => {
      // Prevent concurrent calls
      if (isGeneratingRef.current) {
        return;
      }

      try {
        isGeneratingRef.current = true;
        console.log('[Alert Polling] Generating alerts for all farms...');
        
        // Generate alerts for all farms (no farmId parameter)
        const result = await alertsAPI.generateAlerts(undefined, undefined, getToken);
        
        console.log('[Alert Polling] Alerts generated:', {
          totalAlertsGenerated: result.totalAlertsGenerated || result.alertsGenerated,
          farmsChecked: result.farmsChecked || 1,
        });

        // Refresh alerts list after generation
        const updatedAlerts = await alertsAPI.getAlerts(undefined, getToken);
        setAlerts(updatedAlerts);
      } catch (error) {
        console.error('[Alert Polling] Failed to generate alerts:', error);
      } finally {
        isGeneratingRef.current = false;
      }
    };

    // Generate alerts immediately on mount
    generateAlerts();

    // Set up interval to generate alerts every 5 minutes
    intervalRef.current = setInterval(() => {
      generateAlerts();
    }, POLLING_INTERVAL);

    // Cleanup on unmount
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [enabled, isLoaded, getToken, setAlerts]);

  return {
    isPolling: enabled && isLoaded,
  };
}
