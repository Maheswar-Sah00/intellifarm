"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { Farm, Alert, WeatherData, NDVITrend, WeatherForecast, FarmAnalysis, CropRecommendation, IrrigationMethod } from "@/types";
import { farmsAPI, alertsAPI, weatherAPI, satelliteAPI } from "@/lib/api/client";
import { analyzeFarmConditions } from "@/lib/analysis/farm-analyzer";
import { recommendCrops } from "@/lib/analysis/crop-recommender";

interface UseRealtimeDataOptions {
  farmId: string;
  farm: Farm;
  refreshInterval?: number; // in milliseconds, default 5 minutes
  getToken?: () => Promise<string | null>;
  enabled?: boolean;
}

interface RealtimeDataState {
  alerts: Alert[];
  weatherData: WeatherData[];
  ndviTrend: NDVITrend | null;
  analysis: FarmAnalysis | null;
  recommendations: CropRecommendation[];
  loading: boolean;
  error: Error | null;
  lastUpdated: Date | null;
  nextRefresh: Date | null;
}

export function useRealtimeData({
  farmId,
  farm,
  refreshInterval = 5 * 60 * 1000, // 5 minutes default
  getToken,
  enabled = true,
}: UseRealtimeDataOptions) {
  const [state, setState] = useState<RealtimeDataState>({
    alerts: [],
    weatherData: [],
    ndviTrend: null,
    analysis: null,
    recommendations: [],
    loading: true,
    error: null,
    lastUpdated: null,
    nextRefresh: null,
  });

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isRefreshingRef = useRef(false);

  const fetchData = useCallback(async (showLoading = false) => {
    if (isRefreshingRef.current) return; // Prevent concurrent fetches
    isRefreshingRef.current = true;

    try {
      if (showLoading) {
        setState((prev) => ({ ...prev, loading: true }));
      }

      const lat = farm.location.lat;
      const lng = farm.location.lng;
      const polygonParam = farm.location.polygon
        ? JSON.stringify(farm.location.polygon)
        : undefined;

      // Fetch all data in parallel
      const [alertsData, currentWeather, weatherForecast, ndviTrend] = await Promise.all([
        alertsAPI.getAlerts(farmId, getToken).catch(() => []),
        weatherAPI.getCurrentWeather(lat, lng, getToken).catch(() => null),
        weatherAPI.getWeatherForecast(lat, lng, 30, getToken).catch(() => []),
        satelliteAPI.getNDVITrend(lat, lng, polygonParam, getToken).catch(() => null),
      ]);

      // Combine current weather with forecast
      const allWeatherData: WeatherData[] = [];
      const weatherForecastForAnalysis: WeatherForecast[] = [];

      if (currentWeather) {
        allWeatherData.push({
          date: currentWeather.date,
          temperature: currentWeather.temperature,
          rainfall: currentWeather.rainfall,
          humidity: currentWeather.humidity,
          windSpeed: currentWeather.windSpeed,
        });
        weatherForecastForAnalysis.push(currentWeather);
      }

      // Add forecast data (skip first if we already added current)
      const forecastStart = currentWeather ? 1 : 0;
      weatherForecast.slice(forecastStart).forEach((forecast) => {
        allWeatherData.push({
          date: forecast.date,
          temperature: forecast.temperature,
          rainfall: forecast.rainfall,
          humidity: forecast.humidity,
          windSpeed: forecast.windSpeed,
        });
        weatherForecastForAnalysis.push(forecast);
      });

      // Perform real-time farm analysis
      let analysis: FarmAnalysis | null = null;
      let recommendations: CropRecommendation[] = [];
      
      if (weatherForecastForAnalysis.length > 0) {
        try {
          // Get irrigation method and crop preference from farm data if available
          const irrigationMethod = (farm as any).irrigationMethod as IrrigationMethod | undefined;
          const cropPreference = (farm as any).cropPreference as string | undefined;
          
          analysis = analyzeFarmConditions({
            weatherData: weatherForecastForAnalysis,
            ndviTrend: ndviTrend || null,
            irrigationMethod,
            cropPreference,
          });

          // Generate crop recommendations with real-time analysis
          recommendations = await recommendCrops(
            analysis,
            cropPreference,
            irrigationMethod,
            weatherForecastForAnalysis,
            ndviTrend || null
          );
        } catch (error) {
          console.warn('Failed to generate analysis/recommendations:', error);
        }
      }

      const now = new Date();
      const nextRefreshTime = new Date(now.getTime() + refreshInterval);

      setState({
        alerts: alertsData,
        weatherData: allWeatherData,
        ndviTrend,
        analysis,
        recommendations,
        loading: false,
        error: null,
        lastUpdated: now,
        nextRefresh: nextRefreshTime,
      });

      // Try to generate alerts from real-time data (non-blocking)
      try {
        await alertsAPI.generateAlerts(
          farmId,
          {
            weatherData: weatherForecast,
            ndviTrend,
          },
          getToken
        );
        // Refresh alerts after generation
        const updatedAlerts = await alertsAPI.getAlerts(farmId, getToken).catch(() => alertsData);
        setState((prev) => ({ ...prev, alerts: updatedAlerts }));
      } catch (error) {
        // Silently fail - alert generation is optional
        console.warn("Alert generation failed (non-critical):", error);
      }
    } catch (error) {
      console.error("Failed to fetch real-time data:", error);
      setState((prev) => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error : new Error("Unknown error"),
      }));
    } finally {
      isRefreshingRef.current = false;
    }
  }, [farmId, farm, getToken, refreshInterval]);

  // Initial fetch
  useEffect(() => {
    if (enabled) {
      fetchData(true);
    }
  }, [enabled, farmId]); // Only run on mount or when farmId changes

  // Set up auto-refresh interval
  useEffect(() => {
    if (!enabled) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    intervalRef.current = setInterval(() => {
      fetchData(false); // Don't show loading for background refreshes
    }, refreshInterval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [enabled, refreshInterval, fetchData]);

  // Manual refresh function
  const refresh = useCallback(() => {
    fetchData(true);
  }, [fetchData]);

  return {
    ...state,
    refresh,
    isRefreshing: isRefreshingRef.current,
  };
}

