"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DateSelector } from "@/components/ui/DateSelector";
import { Play, Pause, SkipBack, SkipForward, Clock, Calendar, RefreshCw } from "lucide-react";
import { format, addDays, differenceInDays, isAfter, isBefore } from "date-fns";
import type { SatelliteData, NDVITrend } from "@/types";
import ReactSlider from "react-slider";

interface TimeBasedMonitoringProps {
  satelliteData: SatelliteData[];
  ndviTrend?: NDVITrend | null;
  onDateSelect?: (date: string) => void;
  selectedDate?: string;
  lastUpdated?: Date | null;
  nextImageExpected?: Date | null;
}

export function TimeBasedMonitoring({
  satelliteData,
  ndviTrend,
  onDateSelect,
  selectedDate,
  lastUpdated,
  nextImageExpected,
}: TimeBasedMonitoringProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1); // 1x, 2x, 4x
  const [currentIndex, setCurrentIndex] = useState(0);

  // Get unique dates from satellite data
  const availableDates = useMemo(() => {
    const dates = satelliteData.map((d) => d.date);
    return Array.from(new Set(dates)).sort((a, b) => 
      new Date(a).getTime() - new Date(b).getTime()
    );
  }, [satelliteData]);

  // Find current index based on selected date
  useEffect(() => {
    if (selectedDate) {
      const index = availableDates.indexOf(selectedDate);
      if (index !== -1) {
        setCurrentIndex(index);
      }
    } else if (availableDates.length > 0) {
      setCurrentIndex(availableDates.length - 1); // Default to latest
    }
  }, [selectedDate, availableDates]);

  // Playback animation
  useEffect(() => {
    if (!isPlaying || availableDates.length === 0) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => {
        const next = prev + 1;
        if (next >= availableDates.length) {
          setIsPlaying(false);
          return prev;
        }
        const newDate = availableDates[next];
        onDateSelect?.(newDate);
        return next;
      });
    }, 2000 / playbackSpeed); // 2 seconds base, divided by speed

    return () => clearInterval(interval);
  }, [isPlaying, playbackSpeed, availableDates, onDateSelect]);

  const handleSliderChange = (value: number) => {
    setCurrentIndex(value);
    const date = availableDates[value];
    if (date) {
      onDateSelect?.(date);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      const newIndex = currentIndex - 1;
      setCurrentIndex(newIndex);
      onDateSelect?.(availableDates[newIndex]);
    }
  };

  const handleNext = () => {
    if (currentIndex < availableDates.length - 1) {
      const newIndex = currentIndex + 1;
      setCurrentIndex(newIndex);
      onDateSelect?.(availableDates[newIndex]);
    }
  };

  const currentDateData = availableDates[currentIndex]
    ? satelliteData.find((d) => d.date === availableDates[currentIndex])
    : null;

  // Calculate next image expected date (default: 3 days from last update)
  const nextExpected = nextImageExpected || (lastUpdated ? addDays(lastUpdated, 3) : null);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Time-Based Monitoring</CardTitle>
          <div className="flex items-center gap-2">
            {lastUpdated && (
              <Badge variant="outline" className="text-xs">
                <Clock className="h-3 w-3 mr-1" />
                Updated {format(lastUpdated, "MMM dd, HH:mm")}
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Timeline Slider */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {availableDates.length > 0 && currentIndex < availableDates.length
                ? format(new Date(availableDates[currentIndex]), "MMM dd, yyyy")
                : "No data"}
            </span>
            <span className="text-muted-foreground">
              {currentIndex + 1} / {availableDates.length}
            </span>
          </div>
          
          {availableDates.length > 0 && (
            <div className="px-2">
              <ReactSlider
                className="horizontal-slider"
                thumbClassName="slider-thumb"
                trackClassName="slider-track"
                min={0}
                max={availableDates.length - 1}
                value={currentIndex}
                onChange={handleSliderChange}
                renderThumb={(props, state) => (
                  <div {...props} className="slider-thumb-custom">
                    {state.valueNow + 1}
                  </div>
                )}
              />
            </div>
          )}

          {/* Playback Controls */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={handlePrevious}
                disabled={currentIndex === 0}
              >
                <SkipBack className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setIsPlaying(!isPlaying)}
                disabled={availableDates.length === 0}
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={handleNext}
                disabled={currentIndex >= availableDates.length - 1}
              >
                <SkipForward className="h-4 w-4" />
              </Button>
            </div>

            {/* Speed Control */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Speed:</span>
              <Button
                variant={playbackSpeed === 1 ? "default" : "outline"}
                size="sm"
                onClick={() => setPlaybackSpeed(1)}
              >
                1x
              </Button>
              <Button
                variant={playbackSpeed === 2 ? "default" : "outline"}
                size="sm"
                onClick={() => setPlaybackSpeed(2)}
              >
                2x
              </Button>
              <Button
                variant={playbackSpeed === 4 ? "default" : "outline"}
                size="sm"
                onClick={() => setPlaybackSpeed(4)}
              >
                4x
              </Button>
            </div>
          </div>
        </div>

        {/* Current Date Info */}
        {currentDateData && (
          <div className="grid grid-cols-3 gap-4 p-3 bg-muted rounded-lg">
            <div>
              <p className="text-xs text-muted-foreground">NDVI</p>
              <p className="font-semibold">{currentDateData.ndvi.toFixed(3)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Moisture</p>
              <p className="font-semibold">{currentDateData.moisture}%</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Greenness</p>
              <p className="font-semibold">{currentDateData.greenness}%</p>
            </div>
          </div>
        )}

        {/* Date Selector */}
        <DateSelector
          dates={availableDates}
          selectedDate={availableDates[currentIndex]}
          onDateChange={(date) => {
            const index = availableDates.indexOf(date);
            if (index !== -1) {
              setCurrentIndex(index);
              onDateSelect?.(date);
            }
          }}
          label="Select Historical Date"
        />

        {/* Date Indicators */}
        <div className="space-y-2 pt-2 border-t">
          {lastUpdated && (
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Last Updated:</span>
              </div>
              <span className="font-medium">{format(lastUpdated, "MMM dd, yyyy HH:mm")}</span>
            </div>
          )}
          {nextExpected && (
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Next Image Expected:</span>
              </div>
              <span className="font-medium">{format(nextExpected, "MMM dd, yyyy")}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// Add custom styles for the slider
const sliderStyles = `
  .horizontal-slider {
    width: 100%;
    height: 20px;
  }
  .slider-track {
    top: 50%;
    transform: translateY(-50%);
    height: 4px;
    background: #e5e7eb;
    border-radius: 2px;
  }
  .slider-track.slider-track-0 {
    background: #22c55e;
  }
  .slider-thumb-custom {
    cursor: grab;
    width: 20px;
    height: 20px;
    background: #22c55e;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: 10px;
    font-weight: bold;
    box-shadow: 0 2px 4px rgba(0,0,0,0.2);
  }
  .slider-thumb-custom:active {
    cursor: grabbing;
  }
`;

if (typeof document !== "undefined") {
  const style = document.createElement("style");
  style.textContent = sliderStyles;
  document.head.appendChild(style);
}

