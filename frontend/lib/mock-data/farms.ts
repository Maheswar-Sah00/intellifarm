import type { Farm } from '@/types';

export const mockFarms: Farm[] = [
  {
    id: '1',
    name: 'North Field',
    area: 2.5,
    crop: 'Tomato',
    plantingDate: '2024-01-15',
    soilType: 'Loamy',
    location: {
      lat: 17.3850,
      lng: 78.4867,
      polygon: [
        [17.3850, 78.4867],
        [17.3860, 78.4867],
        [17.3860, 78.4877],
        [17.3850, 78.4877],
        [17.3850, 78.4867],
      ],
    },
    healthScore: 75,
    lastUpdated: new Date().toISOString(),
    region: 'Hyderabad',
  },
  {
    id: '2',
    name: 'South Plot',
    area: 1.8,
    crop: 'Rice',
    plantingDate: '2024-02-01',
    soilType: 'Clay',
    location: {
      lat: 17.3900,
      lng: 78.4900,
      polygon: [
        [17.3900, 78.4900],
        [17.3910, 78.4900],
        [17.3910, 78.4910],
        [17.3900, 78.4910],
        [17.3900, 78.4900],
      ],
    },
    healthScore: 45,
    lastUpdated: new Date(Date.now() - 86400000).toISOString(),
    region: 'Hyderabad',
  },
  {
    id: '3',
    name: 'Demo Farm',
    area: 3.2,
    crop: 'Wheat',
    plantingDate: '2024-01-20',
    soilType: 'Sandy',
    location: {
      lat: 17.3800,
      lng: 78.4800,
      polygon: [
        [17.3800, 78.4800],
        [17.3820, 78.4800],
        [17.3820, 78.4820],
        [17.3800, 78.4820],
        [17.3800, 78.4800],
      ],
    },
    healthScore: 85,
    lastUpdated: new Date().toISOString(),
    region: 'Hyderabad',
  },
];

