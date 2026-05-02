import type { SatelliteData } from '@/types';

export const mockSatelliteData: SatelliteData[] = Array.from({ length: 30 }, (_, i) => {
  const date = new Date();
  date.setDate(date.getDate() - (29 - i));
  return {
    date: date.toISOString(),
    ndvi: 0.4 + Math.random() * 0.4,
    moisture: 40 + Math.random() * 40,
    greenness: 50 + Math.random() * 40,
  };
});

