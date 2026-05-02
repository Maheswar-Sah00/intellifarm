import type { WeatherData } from '@/types';

export const mockWeatherData: WeatherData[] = Array.from({ length: 30 }, (_, i) => {
  const date = new Date();
  date.setDate(date.getDate() - (29 - i));
  return {
    date: date.toISOString(),
    temperature: 25 + Math.random() * 10,
    rainfall: Math.random() > 0.7 ? Math.random() * 20 : 0,
    humidity: 50 + Math.random() * 30,
    windSpeed: Math.random() * 15,
  };
});

