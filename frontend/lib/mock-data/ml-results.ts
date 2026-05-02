import type { MLResult } from '@/types';

export const mockMLResults: MLResult[] = [
  {
    id: '1',
    farmId: '1',
    imageUrl: '/placeholder-leaf.jpg',
    label: 'Early Blight',
    confidence: 78,
    boundingBoxes: [
      { x: 100, y: 150, width: 80, height: 100, label: 'Early Blight' },
    ],
    suggestedActions: [
      'Inspect affected area manually',
      'Consider organic pesticide if confirmed',
      'Take sample for expert review',
    ],
    timestamp: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    id: '2',
    farmId: '2',
    imageUrl: '/placeholder-leaf.jpg',
    label: 'Healthy',
    confidence: 92,
    boundingBoxes: [],
    suggestedActions: ['Continue monitoring'],
    timestamp: new Date(Date.now() - 172800000).toISOString(),
  },
];

